import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { Router } from '@angular/router';
import { InvianChipsAutocompleteComponent } from '@invian/components/chips-autocomplete/chips-autocomplete.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { TranslateModule } from '@ngx-translate/core';
import { FieldsComponent } from '@shared/components/fields/fields.component';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { SortDirection } from '@shared/models/query-params';
import { Report } from '@shared/services/reports/reports.model';
import { ReportsService } from '@shared/services/reports/reports.service';
import { get, set } from 'lodash-es';

interface FieldsData {
    campaign: string;
    advertiser: string;
    responsable: string;
    segment: string;
    ranges?: {
        start: string;
        end: string;
    };
}

@Component({
    selector: 'report-preview',
    templateUrl: 'report-preview.component.html',
    imports: [
        MatButtonModule,
        MatTabsModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianChipsAutocompleteComponent,
        InvianValidationErrorPipe,
        FieldsComponent,
    ],
})
export class ReportPreviewComponent extends InvianCloseDialog<ReportPreviewComponent> implements OnInit {
    public sendEmailControl = new FormControl<boolean>(true);
    public reportForm: FormGroup = new FormGroup({});
    public emailForm!: FormGroup;
    public fieldsData: FieldsData | null = null;
    public loading = false;

    public emailsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'email',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
            tooltip: (row) => {
                if (row) {
                    return `${row.name} ${row.lastname} <${row.email}>`;
                }
                return '';
            },
            settings: {
                validationPattern: InvianValidators.emailRegex,
            },
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialogRef: MatDialogRef<ReportPreviewComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Report,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private reportsService: ReportsService,
        public filesService: FilesService
    ) {
        super();

        this.initForm();
        this.setFieldsData();
    }

    ngOnInit() {
        this.onBeforeClose();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private initForm(): void {
        this.emailForm = new FormGroup({
            emails: new FormControl<string[] | null>(null, [Validators.required]),
            subject: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
        });
    }

    private setFieldsData(): void {
        this.fieldsData = {
            campaign: get(this.data, 'metadata.campaign.name', ''),
            advertiser: get(this.data, 'metadata.campaign.advertiser.name', ''),
            responsable: get(this.data, 'metadata.responsable', ''),
            segment: get(this.data, 'metadata.segment', ''),
            ranges: {
                start: get(this.data, 'metadata.campaign.start_date', ''),
                end: get(this.data, 'metadata.campaign.finish_date', ''),
            },
        };
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    private setMetadata(): void {
        const reportFormValue = this.reportForm.value;

        set(this.data, 'metadata.campaign.name', get(reportFormValue, 'campaign', ''));
        set(this.data, 'metadata.campaign.advertiser.name', get(reportFormValue, 'advertiser', ''));
        set(
            this.data,
            'metadata.campaign.advertiser.business_name',
            get(this.data, 'metadata.campaign.advertiser.business_name', get(reportFormValue, 'advertiser', ''))
        );
        set(this.data, 'metadata.responsable', get(reportFormValue, 'responsable', ''));
        set(this.data, 'metadata.segment', get(reportFormValue, 'segment', ''));
        set(this.data, 'metadata.template_type', get(reportFormValue, 'template_type', undefined));
        set(this.data, 'metadata.observation', get(reportFormValue, 'observation', undefined));

        const emailFormValue = this.emailForm.value;

        set(this.data, 'actions.email.to', get(emailFormValue, 'emails', null));
        set(this.data, 'actions.email.subject', get(emailFormValue, 'subject', null));
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.reportForm);
    }

    public onEnableEmail(): void {
        if (this.sendEmailControl.value) {
            this.emailForm.controls['subject'].addValidators(Validators.required);
            this.emailForm.controls['emails'].addValidators(Validators.required);
        } else {
            this.emailForm.controls['subject'].reset();
            this.emailForm.controls['emails'].reset();

            this.emailForm.controls['subject'].removeValidators(Validators.required);
            this.emailForm.controls['emails'].removeValidators(Validators.required);
        }

        this.emailForm.controls['subject'].updateValueAndValidity();
        this.emailForm.controls['emails'].updateValueAndValidity();
    }

    public generateReport(): void {
        this.setMetadata();

        this.loading = true;
        this.reportForm.disable();
        this.emailForm.disable();
        this.sendEmailControl.disable();

        this.reportsService.createReport(this.data).subscribe({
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

                this.loading = false;
                this.reportForm.enable();
                this.emailForm.enable();
                this.sendEmailControl.enable();
            },
        });
    }
}
