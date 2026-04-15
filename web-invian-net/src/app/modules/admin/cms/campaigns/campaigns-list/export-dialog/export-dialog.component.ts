/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { FieldsComponent } from '@shared/components/fields/fields.component';
import { QueryParams } from '@shared/models/query-params';
import { BasicSelector } from '@shared/models/simple.model';
import { ProfileService } from '@shared/services/profile.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { set } from 'lodash-es';
import { catchError, concat } from 'rxjs';

interface ExportDialogData {
    type: 'campaign' | 'campaigns';
    campaign?: Campaign;
    filters?: any;
}

interface FieldsData {
    file_name?: string;
    file_url?: string;
}

@Component({
    selector: 'app-export-dialog',
    templateUrl: './export-dialog.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        FieldsComponent,
    ],
})
export class ExportDialogComponent implements OnInit {
    public templateFormControl = new FormControl<number | null>(null, Validators.required);
    public typeFormControl = new FormControl<string | null>('campaigns_arts_faces', Validators.required);
    public selectedTemplate: Template | null = null;
    public reportForm: FormGroup = new FormGroup({});
    public fieldsData: FieldsData | null = null;
    public errors = 0;

    public loading = {
        general: false,
        templates: false,
    };

    public templateSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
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

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public data: ExportDialogData,
        private matDialogRef: MatDialogRef<ExportDialogComponent>,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private templatesService: TemplatesService,
        private reportsService: ReportsService,
        private profileService: ProfileService
    ) {}

    ngOnInit(): void {
        this.getTemplates();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTemplates(): void {
        this.loading.templates = true;
        this.templateFormControl.disable();

        const observables = [];
        const templates: Template[] = [];

        switch (this.data.type) {
            case 'campaign':
                observables.push(
                    this.getAllTemplatesService({
                        references: [REPORT_REFERENCES.UNITS_CAMPAIGNS, REPORT_REFERENCES.CAMPAIGNS_DETAILS],
                        is_public: true,
                        paginate: false,
                    })
                );

                observables.push(
                    this.getAllTemplatesService({
                        references: [
                            `units.campaign_custom.${this.profileService.profile.client?.id}.pptx`,
                            `units.campaign_custom.${this.profileService.profile.client?.id}.xlsx`,
                            `units.campaign_custom_02.${this.profileService.profile.client?.id}.xlsx`,
                        ],
                        is_public: false,
                        paginate: false,
                    })
                );

                break;
            case 'campaigns':
                observables.push(
                    this.getAllTemplatesService({
                        references: [REPORT_REFERENCES.CAMPAIGNS, REPORT_REFERENCES.CAMPAIGNS_DETAILS],
                        is_public: true,
                        paginate: false,
                    })
                );

                observables.push(
                    this.getAllTemplatesService({
                        references: [
                            `units.campaign_custom.${this.profileService.profile.client?.id}.xlsx`,
                            `units.campaign_custom_02.${this.profileService.profile.client?.id}.xlsx`,
                        ],
                        is_public: false,
                        paginate: false,
                    })
                );

                break;
        }

        concat(...observables).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    templates.push(...response.data);
                }
            },
            complete: () => {
                this.templateSelectorConfig.dataSource = templates;
                this.templateFormControl.enable();
                this.loading.templates = false;
            },
        });
    }

    private getAllTemplatesService(params: QueryParams) {
        return this.templatesService.all(params).pipe(catchError(() => []));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public templateSelectionChange(data: Template): void {
        this.selectedTemplate = data;
    }

    public submit(): void {
        if (
            !this.selectedTemplate ||
            !this.templateFormControl.dirty ||
            this.templateFormControl.invalid ||
            this.reportForm.invalid ||
            this.errors > 0 ||
            this.loading.general
        ) {
            return;
        }

        this.loading.general = true;
        this.templateFormControl.disable();
        this.typeFormControl.disable();
        this.reportForm.disable();

        const metadata = {
            timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
            filters: {},
        };

        const formValue = this.reportForm.value;

        if (formValue.file_name) set(metadata, 'file_name', formValue.file_name);
        if (formValue.file_url) set(metadata, 'file_url', formValue.file_url);

        if (this.data.type === 'campaigns') {
            set(metadata, 'filters', this.data.filters);
        }

        switch (this.data.type) {
            case 'campaign':
                switch (this.selectedTemplate.reference) {
                    case REPORT_REFERENCES.UNITS_CAMPAIGNS:
                        if (this.data.campaign) set(metadata, 'filters.campaign_id', this.data.campaign.id);
                        break;
                    case REPORT_REFERENCES.CAMPAIGNS_DETAILS:
                        if (this.data.campaign) set(metadata, 'filters.campaigns', [this.data.campaign.id]);
                        set(metadata, 'filters.type', this.typeFormControl.value);
                        break;
                    case `units.campaign_custom.${this.profileService.profile.client?.id}.pptx`:
                        if (this.data.campaign) set(metadata, 'filters.campaign_id', this.data.campaign.id);
                        break;
                    case `units.campaign_custom.${this.profileService.profile.client?.id}.xlsx`:
                        if (this.data.campaign) set(metadata, 'filters.campaigns', [this.data.campaign.id]);
                        break;
                    case `units.campaign_custom_02.${this.profileService.profile.client?.id}.xlsx`:
                        if (this.data.campaign) set(metadata, 'filters.campaigns', [this.data.campaign.id]);
                        break;
                }
                break;
            case 'campaigns':
                switch (this.selectedTemplate.reference) {
                    case REPORT_REFERENCES.CAMPAIGNS_DETAILS:
                        set(metadata, 'filters.type', this.typeFormControl.value);
                }
                break;
        }

        const params = {
            reference: this.selectedTemplate.reference,
            metadata: metadata,
        };

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.matDialogRef.close();
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianConfirmation
                        .queueReport()
                        .afterClosed()
                        .subscribe((result) => {
                            if (result === 'confirmed') {
                                this.matDialogRef.close();
                                this.router.navigate(['dashboard/reports-log']);
                            }
                        });
                }

                this.templateFormControl.enable();
                this.typeFormControl.enable();
                this.reportForm.enable();
                this.loading.general = false;
            },
        });
    }
}
