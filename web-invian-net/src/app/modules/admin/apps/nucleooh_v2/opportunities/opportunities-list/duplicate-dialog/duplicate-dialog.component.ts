import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FacesErrorListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/faces-error-list/faces-error-list.component';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { DuplicateOpportunityBody, Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { VSPDetails } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { BasicSelector } from '@shared/models/simple.model';
import { addDays, addYears, startOfDay } from 'date-fns';

@Component({
    selector: 'app-duplicate-dialog',
    templateUrl: './duplicate-dialog.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianInputDateRangeComponent,
        FuseAlertComponent,
        FacesErrorListComponent,
    ],
})
export class DuplicateDialogComponent implements OnInit {
    public formGroup: FormGroup;
    public summary: VSPDetails | null = null;

    public loading = {
        general: false,
        summary: false,
    };

    public typeSelectorConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'basic_information',
                label: 'basic_information.label',
            },
            {
                value: 'basic_information_arts',
                label: 'basic_information.and_arts',
            },
            {
                value: 'basic_information_faces',
                label: 'basic_information.and_faces',
            },
            {
                value: 'basic_information_distribution',
                label: 'basic_information.and_distribution',
            },
        ],
    };

    public today = startOfDay(new Date());
    public tomorrow = addDays(this.today, 1);
    public nextYear = addYears(this.today, 1);
    public range: DateRange<string> | null = null;

    protected error: HttpErrorResponse | null = null;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Opportunity,
        private matDialogRef: MatDialogRef<DuplicateDialogComponent>,
        private opportunitiesService: OpportunitiesService,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = new FormGroup({
            opportunities_id: new FormControl(data.id),
            type: new FormControl<string>('basic_information_distribution', Validators.required),
            start_date: new FormControl<string | null>(null, Validators.required),
            finish_date: new FormControl<string | null>(null, Validators.required),
        });
    }

    ngOnInit(): void {
        this.getSummary();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSummary(): void {
        this.loading.summary = true;

        const params = {
            opportunity: this.data.id,
        };
        this.opportunitiesService.getOpportunitySummary(params).subscribe({
            next: (response) => {
                this.summary = response.data[0];
                this.loading.summary = false;
            },
            error: () => {
                this.loading.summary = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onTypeSelected(): void {
        this.error = null;
    }

    public onDateSelected(): void {
        this.error = null;

        const formValues = this.formGroup.value;

        if (formValues.start_date && formValues.finish_date) {
            this.range = {
                start: Dates.format(formValues.start_date, DateFormat.DATE_01),
                end: Dates.format(formValues.finish_date, DateFormat.DATE_01),
            };
        } else {
            this.range = null;
        }
    }

    public onCloseDialog(): void {
        this.matDialogRef.close();
    }

    public submit(): void {
        if (
            this.loading.general ||
            this.loading.summary ||
            this.formGroup.invalid ||
            (this.formGroup.controls['type'].value === 'basic_information_distribution' &&
                this.summary &&
                ((this.summary.arts_without_faces ?? 0) > 0 ||
                    (this.summary.faces_digital_without_arts ?? 0) > 0 ||
                    (this.summary.faces_static_without_arts ?? 0) > 0))
        ) {
            return;
        }

        this.formGroup.disable();
        this.loading.general = true;

        const value = this.formGroup.value;

        const params: DuplicateOpportunityBody = {
            opportunities_id: value.opportunities_id,
            type: value.type,
            start_date: this.range!.start,
            finish_date: this.range!.end,
            notify_new_opportunity: true,
        };

        this.opportunitiesService.duplicateOpportunity(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.general = false;
                this.formGroup.enable();
                this.matDialogRef.close(response.data);
            },
            error: (error: HttpErrorResponse) => {
                this.formGroup.enable();
                this.loading.general = false;

                this.invianMessages.error(error.error?.message || error.message);

                if (error.status === 406) {
                    this.error = error;
                }
            },
        });
    }
}
