/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { FieldsComponent } from '@shared/components/fields/fields.component';
import { QueryParams } from '@shared/models/query-params';
import { ReportsService } from '@shared/services/reports/reports.service';
import { set } from 'lodash-es';
import { catchError, concat } from 'rxjs';

export interface NucleoohExportDialogData {
    rangeFilter: DateRange<string>;
    groupedBy?: 'creator' | 'responsible';
    rangeColumn: string;
}

interface FieldsData {
    opportunity_user_role?: string;
}

@Component({
    selector: 'app-nucleooh-export-dialog',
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
export class NucleoohExportDialogComponent implements OnInit {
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
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public data: NucleoohExportDialogData,
        private matDialogRef: MatDialogRef<NucleoohExportDialogComponent>,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private templatesService: TemplatesService,
        private reportsService: ReportsService
    ) {}

    ngOnInit(): void {
        this.fieldsData = {
            opportunity_user_role: this.data.groupedBy!,
        };
        this.getTemplates();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTemplates(): void {
        this.loading.templates = true;
        this.templateFormControl.disable();

        const templates: Template[] = [];

        const observables = [
            this.getAllTemplatesService({
                references: ['nucleooh_v2.dashboard_users.xlsx', 'nucleooh_v2.dashboard_flows.xlsx'],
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

        const metadata: any = {
            timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
            filters: {
                range_column: this.data.rangeColumn,
                ranges: {
                    start: this.data.rangeFilter.start,
                    end: this.data.rangeFilter.end,
                },
            },
        };

        const formValue = this.reportForm.value;

        if (formValue.opportunity_user_role) {
            set(metadata, 'opportunity_user_role', formValue.opportunity_user_role);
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
