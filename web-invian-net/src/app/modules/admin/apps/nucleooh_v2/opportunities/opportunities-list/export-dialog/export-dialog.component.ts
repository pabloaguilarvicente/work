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
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { FieldsComponent } from '@shared/components/fields/fields.component';
import { QueryParams } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { ProfileService } from '@shared/services/profile.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { get, set } from 'lodash-es';
import { catchError, concat } from 'rxjs';

interface ExportDialogData {
    type: 'opportunity' | 'opportunities';
    opportunity?: any;
    filters: any;
}

interface FieldsData {
    opportunity_id?: number;
    type?: string;
    opportunity_types?: number | null;
}

@Component({
    selector: 'app-export-dialog',
    templateUrl: './export-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        FieldsComponent,
    ],
})
export class ExportDialogComponent implements OnInit {
    public templateFormControl = new FormControl<number | null>(null, Validators.required);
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
            captions: 'description',
        },
        dataSource: [],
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
    ) {
        this.setFieldsData();
    }

    ngOnInit(): void {
        this.getTemplates();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setFieldsData(): void {
        this.fieldsData = {
            opportunity_id: get(this.data, 'opportunity.id', null),
            type: 'opportunities_arts_faces',
            opportunity_types: get(this.data, 'filters.opportunity_types', null),
        };
    }

    private getTemplates(): void {
        this.loading.templates = true;
        this.templateFormControl.disable();

        const observables = [];
        const templates: Template[] = [];

        switch (this.data.type) {
            case 'opportunity':
                observables.push(
                    this.getAllTemplatesService({
                        services: ServiceId.NUCLEOOH,
                        is_public: false,
                        paginate: false,
                    })
                );

                observables.push(
                    this.getAllTemplatesService({
                        references: [
                            REPORT_REFERENCES.NUCLEOOH_OPPORTUNITY_PDF,
                            REPORT_REFERENCES.NUCLEOOH_OPPORTUNITIES_DETAILS_XLSX,
                        ],
                        is_public: true,
                        paginate: false,
                    })
                );

                break;
            case 'opportunities':
                observables.push(
                    this.getAllTemplatesService({
                        references: [
                            `nucleooh_v2.custom.opportunity_01.${this.profileService.profile.client?.id}.xlsx`,
                        ],
                        is_public: false,
                        paginate: false,
                    })
                );

                observables.push(
                    this.getAllTemplatesService({
                        references: [
                            REPORT_REFERENCES.OPPORTUNITIES,
                            REPORT_REFERENCES.NUCLEOOH_OPPORTUNITIES_DETAILS_XLSX,
                            REPORT_REFERENCES.NUCLEOOH_OPPORTUNITIES_FLOWS,
                        ],
                        is_public: true,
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
        this.reportForm.disable();

        const metadata = {
            timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
            filters: {},
        };

        if (this.data.type === 'opportunities') {
            set(metadata, 'filters', this.data.filters);
        }

        const formValue = this.reportForm.value;

        if (formValue.opportunity_id) set(metadata, 'filters.opportunity_id', formValue.opportunity_id);
        if (formValue.type) set(metadata, 'filters.type', formValue.type);

        const params = {
            reference: this.selectedTemplate?.reference,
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
                this.reportForm.enable();
                this.loading.general = false;
            },
        });
    }
}
