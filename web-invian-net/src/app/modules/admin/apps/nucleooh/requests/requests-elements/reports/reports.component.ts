/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { AddFileDialogComponent } from '@modules/admin/apps/nucleooh/requests/requests-elements/reports/add-file-dialog/add-file-dialog.component';
import { Request, RequestReport, RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-reports',
    templateUrl: 'reports.component.html',
    imports: [
        NgClass,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        TranslateModule,
        InvianFileSizesPipe,
        InvianTableComponent,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
    ],
})
export class ReportsComponent implements OnInit, OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'created_by', label: 'created_by.label' },
            cell: 'created_by.avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.created_by ? row.created_by.name + ' ' + row.created_by.lastname : 'Invian';
                },
                avatar: (row) => {
                    if (row.created_by) {
                        return {
                            id: row.created_by.id,
                            name: row.created_by.name,
                            lastname: row.created_by.lastname,
                            avatar_url:
                                row.created_by.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.created_by.avatar_url,
                        };
                    } else {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'template', label: 'template.label' },
            cell: 'template.name',
            type: 'text',
            sortable: true,
            hide: { label: 'template.label', visible: true },
        },
        {
            header: { key: 'service.name', label: 'service.label' },
            cell: 'service.name',
            type: 'text',
            sortable: true,
            hide: { label: 'service.label', visible: true },
        },
        {
            header: { key: 'advertiser', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'request.campaign', label: 'request.label' },
            cell: 'request.name',
            type: 'text',
            sortable: true,
            hide: { label: 'request.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'privacity', label: 'privacity.label' },
            cell: [{ value: 'is_published' }, { value: 'finished_at' }],
            type: 'template',
            sortable: false,
            hide: { label: 'privacity.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    private onDestroy = new Subject<void>();
    private reportsLength = 0;
    public request!: Request;
    public requestSettings!: RequestSettings;
    public serviceParams: ServiceParams = {
        route: 'nucleooh/requests/reports',
        params: {
            fields: [],
            sort: {
                created_at: SortDirection.DESC,
            },
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private requestService: RequestsService,
        public stepperService: StepperService,
        private invianUploadingService: InvianUploadingService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            if (!request || !this.newRequestHaveRelevantChanges(request)) return;

            this.request = request;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.requests', this.request.id));
        });

        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;
        });

        this.handleFileUploadCompletion();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleFileUploadCompletion(): void {
        this.invianUploadingService.uploadFinished$.pipe(takeUntil(this.onDestroy)).subscribe((fileUploaded) => {
            if (!fileUploaded) return;

            if (fileUploaded.id === this.router.routerState.snapshot.url + '#reports') {
                this.serviceParams = cloneDeep(this.serviceParams);
            }
        });
    }

    private newRequestHaveRelevantChanges(newRequest: Request): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
    }

    private prepareArtForm(art: FormGroup): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('file', artValue.file);
        formData.append('name', artValue.name || Files.getFilename(artValue.file.name));
        formData.append('requests_id', this.request!.id.toString());

        return formData;
    }

    private reportToString(report: RequestReport): string {
        let text = `*${this.translateService.instant('report.label')}*\n`;

        if (report.request) {
            text += `${this.translateService.instant('request.label')}: `;
            text += `${report.request.name} \n`;
        }

        if (report.name) {
            text += `${this.translateService.instant('name.label')}: `;
            text += `${report.name} \n`;
        }

        if (report.created_by) {
            text += `${this.translateService.instant('created_by.label')}: `;
            text += `${report.created_by.name} ${report.created_by.lastname} \n`;
        }

        if (report.service) {
            text += `${this.translateService.instant('service.label')}: `;
            text += `${report.service.name} \n`;
        }

        if (report.advertiser) {
            text += `${this.translateService.instant('advertiser.label')}: `;
            text += `${report.advertiser.name} \n`;
        }

        if (report.url) {
            text += `URL: ${BaseUrl.format(report.url)} \n`;
        }

        if (report.type) {
            text += `${this.translateService.instant('type.label')}: `;
            text += `${report.type} \n`;
        }

        if (report.created_at) {
            text += `${this.translateService.instant('created_date.label')}: `;
            text += `${Dates.format(report.created_at, DateFormat.DATETIME_06)} \n`;
        }

        return text;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public copyToClipboard(row: RequestReport) {
        this.clipboard.copy(this.reportToString(row));
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    /**
     * Deletes a report log.
     * @param data Optional data to be passed to the method.
     */
    public deleteReport(data?: any) {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.requestService.deleteReportLog(data.id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);

                            this.serviceParams = cloneDeep(this.serviceParams);
                        },
                    });
                }
            });
    }

    public onPublish(id: number, value: boolean): void {
        const params = {
            is_published: value,
        };
        this.requestService.editReportLog(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public onTotalChange(total: number) {
        this.reportsLength = total;
        this.requestService.setRequestSettingsByKey('fullfilled.reports', this.reportsLength);
    }

    /**
     * Opens a dialog to add files.
     * @param report Optional data to pass to the dialog.
     */
    public openDialogToAddFiles(report?: any) {
        const dialogRef = this.matDialog.open(AddFileDialogComponent, {
            maxWidth: '750px',
            width: '100%',
            data: {
                requestId: this.request?.id,
                report: report,
            },
        });
        dialogRef.afterClosed().subscribe((data) => {
            if (report) {
                this.serviceParams = cloneDeep(this.serviceParams);
                return;
            }

            if (!data) return;

            const formDatas: FormData[] = [];

            data.forEach((artForm: FormGroup) => {
                formDatas.push(this.prepareArtForm(artForm));
            });

            this.invianUploadingService.uploadFilesNext = {
                route: '/nucleooh/requests/reports',
                formData: formDatas,
                listenerRoute: this.router.routerState.snapshot.url + '#reports',
            };
        });
    }

    public openFile(row: RequestReport) {
        if (!row.url) return;
        Files.open(BaseUrl.format(row.url));
    }

    public getStatus(data: any): string {
        if (data.is_published) {
            return 'public';
        } else {
            return 'private';
        }
    }
}
