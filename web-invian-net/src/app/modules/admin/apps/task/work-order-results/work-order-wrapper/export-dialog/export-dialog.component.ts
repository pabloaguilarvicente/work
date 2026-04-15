import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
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
import { ReportsService } from '@shared/services/reports/reports.service';
import { get, set } from 'lodash-es';
import { catchError, concat } from 'rxjs';

interface ExportMetadata {
    work_orders_length: number;
    activities_length: number;
    filters: {
        type_licences: string;
        ranges: {
            start: string | null;
            end: string | null;
        };
        tasks_id: number | null;
        tasks: number[] | null;
        work_orders?: number[];
        status?: string;
        cities?: number[] | null;
        unit_types?: number[] | null;
        routes?: number | null;
    };
}

interface FieldsData {
    max_quantity_rows: number;
    max_quantity_activities: number;
    work_orders: number[];
    tasks_id: number | null;
    tasks: number[] | null;
    ranges: {
        start: string | null;
        end: string | null;
    };
}

@Component({
    selector: 'app-export-dialog',
    templateUrl: './export-dialog.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinner,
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
        private matDialogRef: MatDialogRef<ExportDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: ExportMetadata,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private templatesService: TemplatesService,
        private reportsService: ReportsService
    ) {
        if (data) {
            this.setFieldsData();
        }
    }

    ngOnInit(): void {
        this.getTemplates();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setFieldsData(): void {
        this.fieldsData = {
            max_quantity_rows: get(this.data, 'work_orders_length', 0),
            max_quantity_activities: get(this.data, 'activities_length', 0),
            work_orders: get(this.data, 'filters.work_orders', []),
            tasks_id: get(this.data, 'filters.tasks_id', null),
            tasks: get(this.data, 'filters.tasks', []),
            ranges: {
                start: get(this.data, 'filters.ranges.start', null),
                end: get(this.data, 'filters.ranges.end', null),
            },
        };
    }

    private getAllTemplatesService(params: QueryParams) {
        return this.templatesService.all(params).pipe(catchError(() => []));
    }

    private getTemplates(): void {
        this.loading.templates = true;

        const templates: Template[] = [];

        const observables = [
            this.getAllTemplatesService({
                services: ServiceId.TASK,
                is_public: false,
                paginate: false,
            }),
            this.getAllTemplatesService({
                references: [
                    REPORT_REFERENCES.DASHBOARD_WORK_ORDERS_ACTIVITIES,
                    REPORT_REFERENCES.VTA_WORK_ORDERS_TASKS_GROUP_ACTIVITIES,
                    REPORT_REFERENCES.VTA_WORK_ORDERS_TASKS_SOLID,
                ],
                is_public: true,
                paginate: false,
            }),
        ];

        concat(...observables).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    templates.push(...response.data);
                }
            },
            complete: () => {
                this.templateSelectorConfig.dataSource = templates;
                this.loading.templates = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public selectionChange(event: Template): void {
        this.selectedTemplate = event;
    }

    public submit(): void {
        if (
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

        // PDF report needs status
        this.data.filters.status = 'finalized';

        const metadata = {
            timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
            filters: this.data.filters,
        };

        const formValue = this.reportForm.value;

        if (formValue.ranges) set(metadata, 'filters.ranges', formValue.ranges);

        if (formValue.revision) set(metadata, 'revision', formValue.revision);
        if (formValue.approval) set(metadata, 'approval', formValue.approval);
        if (formValue.observation) set(metadata, 'observation', formValue.observation);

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
