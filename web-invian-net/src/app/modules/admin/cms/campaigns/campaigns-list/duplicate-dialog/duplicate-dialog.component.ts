import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { FastDateFilter } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { CampaignsImportService } from '@modules/admin/cms/campaigns/campaigns-import/campaigns-import.service';
import { Campaign, VSPDetails } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { PersonCategory } from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.model';
import { UsersCategoriesService } from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceId } from '@shared/models/services.model';
import { BasicSelector } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { ProfileService } from '@shared/services/profile.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { addMonths, addWeeks, endOfDay, isSameDay, startOfDay } from 'date-fns';

@Component({
    selector: 'app-duplicate-dialog',
    templateUrl: './duplicate-dialog.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianFilterDateComponent,
        FuseAlertComponent,
    ],
})
export class DuplicateDialogComponent implements OnInit {
    public formGroup: FormGroup;
    public salesExecutive: PersonCategory | null | undefined = null;
    public campaignSummary: VSPDetails | null = null;
    public haveBoard = this.clientsService.services.find((service) => service.id === ServiceId.BOARD) !== undefined;
    public campaignHasSameDates = false;

    public loading = {
        general: false,
        campaign_summary: false,
        sales_executive: false,
    };

    public typeSelectorConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'campaigns',
                label: 'basic_information.label',
            },
            {
                value: 'campaigns_arts',
                label: 'basic_information.and_arts',
            },
            {
                value: 'campaigns_faces',
                label: 'basic_information.and_faces',
            },
            {
                value: 'campaigns_arts_faces',
                label: 'basic_information.and_distribution',
            },
        ],
    };

    public fastDateRanges = new Map<string, DateRange<Date>>([
        [
            'time_system.today',
            {
                start: startOfDay(new Date()),
                end: endOfDay(new Date()),
            },
        ],
        [
            'time_system.next_week',
            {
                start: startOfDay(new Date()),
                end: addWeeks(endOfDay(new Date()), 1),
            },
        ],
        [
            'time_system.next_month',
            {
                start: startOfDay(new Date()),
                end: addMonths(endOfDay(new Date()), 1),
            },
        ],
    ]);

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public data: Campaign,
        private matDialogRef: MatDialogRef<DuplicateDialogComponent>,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private clientsService: ClientsService,
        private reportsService: ReportsService,
        private campaignsImportService: CampaignsImportService,
        private campaignsService: CampaignsService,
        private usersCategoriesService: UsersCategoriesService
    ) {
        this.formGroup = new FormGroup({
            campaign_id: new FormControl(data.id),
            type: new FormControl<string | null>(null, Validators.required),
            replicate_to_board: new FormControl<boolean>(false),
            with_availability: new FormControl<boolean>(false),
            start_date: new FormControl<string | null>(null, Validators.required),
            finish_date: new FormControl<string | null>(null, Validators.required),
            period: new FormControl<string | null>(null),
            segments: new FormControl<string[] | null>(null),
        });
    }

    ngOnInit(): void {
        this.getCampaignSummary();
        this.getSalesExecutive();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaignSummary(): void {
        this.loading.campaign_summary = true;

        const params = {
            fields: [
                'id',
                'total.arts_without_faces',
                'total.faces_digital_without_arts',
                'total.faces_static_without_arts',
                'total.faces_static',
                'total.faces_digital',
            ],
        };
        this.campaignsService.find(this.data.id, params).subscribe({
            next: (response) => {
                this.campaignSummary = response.data.total;
                this.loading.campaign_summary = false;
            },
            error: () => {
                this.loading.campaign_summary = false;
            },
        });
    }

    private getSalesExecutive(): void {
        const responsablesId = this.profileService.profile.client?.settings.campaigns_categories_responsables_id;

        if (!responsablesId || responsablesId.length === 0) return;

        this.loading.sales_executive = true;

        const params = {
            fields: ['id', 'category'],
            paginate: false,
        };
        this.usersCategoriesService.getAll(this.data.responsable.id, params).subscribe({
            next: (response) => {
                this.salesExecutive = response.data.find((item) => item.category.id === responsablesId[0]);
                this.loading.sales_executive = false;
            },
            error: () => {
                this.loading.sales_executive = false;
            },
        });
    }

    public onTypeChange(): void {
        if (
            (this.formGroup.controls['type'].value === 'campaigns_faces' ||
                this.formGroup.controls['type'].value === 'campaigns_arts_faces') &&
            this.campaignSummary &&
            this.campaignSummary.faces_static > 0 &&
            this.campaignSummary.faces_digital === 0 &&
            this.haveBoard
        ) {
            this.formGroup.controls['replicate_to_board'].setValue(true);
            this.formGroup.controls['with_availability'].setValue(true);

            this.formGroup.controls['start_date'].removeValidators(Validators.required);
            this.formGroup.controls['start_date'].updateValueAndValidity();

            this.formGroup.controls['finish_date'].removeValidators(Validators.required);
            this.formGroup.controls['finish_date'].updateValueAndValidity();

            this.formGroup.controls['period'].addValidators(Validators.required);
            this.formGroup.controls['period'].updateValueAndValidity();

            this.formGroup.controls['segments'].addValidators(Validators.required);
            this.formGroup.controls['segments'].updateValueAndValidity();
        } else {
            this.formGroup.controls['replicate_to_board'].setValue(false);
            this.formGroup.controls['with_availability'].setValue(false);

            this.formGroup.controls['start_date'].addValidators(Validators.required);
            this.formGroup.controls['start_date'].updateValueAndValidity();

            this.formGroup.controls['finish_date'].addValidators(Validators.required);
            this.formGroup.controls['finish_date'].updateValueAndValidity();

            this.formGroup.controls['period'].removeValidators(Validators.required);
            this.formGroup.controls['period'].updateValueAndValidity();

            this.formGroup.controls['segments'].removeValidators(Validators.required);
            this.formGroup.controls['segments'].updateValueAndValidity();
        }
    }

    public onRangeDatesChange(value: FastDateFilter<Date> | null): void {
        if (!value?.range) return;

        this.formGroup.controls['period'].setValue(value.period?.name ?? null);
        this.formGroup.controls['segments'].setValue(value.segment?.name ? [value.segment.name] : null);

        if (value.range) {
            this.formGroup.controls['start_date'].setValue(Dates.format(value.range.start, DateFormat.DATE_01));
            this.formGroup.controls['finish_date'].setValue(Dates.format(value.range.end, DateFormat.DATE_01));

            if (
                isSameDay(new Date(this.data.start_date + DateFormat.START_HOUR), value.range.start) &&
                isSameDay(new Date(this.data.finish_date + DateFormat.END_HOUR), value.range.end)
            ) {
                this.campaignHasSameDates = true;
            } else {
                this.campaignHasSameDates = false;
            }
        }
    }

    public onCloseDialog(): void {
        this.matDialogRef.close();
    }

    public submit(): void {
        this.formGroup.disable();
        this.loading.general = true;

        const params = {
            reference: REPORT_REFERENCES.DUPLICATE_CAMPAIGN,
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                filters: this.formGroup.value,
            },
        };

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data?.url) {
                    this.campaignsImportService.fileData = {
                        url: response.data.url,
                        name: `${Files.getFilename(response.data.url)}${Files.getExtension(response.data.url)}`,
                        type: this.formGroup.controls['type'].value,
                        replicate_to_board:
                            this.formGroup.controls['type'].value === 'campaigns_faces' ||
                            this.formGroup.controls['type'].value === 'campaigns_arts_faces'
                                ? this.formGroup.controls['replicate_to_board'].value
                                : false,
                    };

                    this.router.navigate(['/cms/campaigns/import']);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.matDialogRef.close();
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianMessages.error(
                        error.error?.message || error.message,
                        'error.request.504.label',
                        'error.request.504.message'
                    );
                }
                this.loading.general = false;
                this.formGroup.enable();
            },
        });
    }
}
