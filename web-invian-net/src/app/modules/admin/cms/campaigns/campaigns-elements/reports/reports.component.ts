/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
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
import { ListenerUpload } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { AddFileDialogCustomComponent } from '@modules/admin/cms/campaigns/campaigns-elements/reports/add-file-dialog-custom/add-file-dialog-custom.component';
import { EmailDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/reports/email-dialog/email-dialog.component';
import { Campaign, CampaignReport, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { Log } from '@modules/admin/dashboard/reports-log/reports-log.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AddFileDialogComponent } from '@shared/components/dialogs/add-file-dialog/add-file-dialog.component';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, isNil, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'campaigns-reports',
    templateUrl: './reports.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianFileSizesPipe,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
    ],
})
export class ReportsComponent implements OnInit, OnDestroy {
    public campaign: Campaign | null = null;
    public campaignSettings!: CampaignSettings;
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
            header: { key: 'campaign', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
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
    public serviceParams: ServiceParams = {
        route: 'reports/logs',
        params: {
            fields: [
                'status',
                'created_by',
                'name',
                'template',
                'service',
                'advertiser',
                'campaign',
                'type',
                'created_at',
                'id',
                'size',
                'is_published',
                'url',
                'finalized',
            ],
            sort: {
                created_at: SortDirection.DESC,
            },
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    private listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#reports',
    };

    public reportsLoading = new Set<number>();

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
        private invianUploadingService: InvianUploadingService,
        public stepperService: StepperService,
        private profileService: ProfileService,
        private campaignService: CampaignsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign) return;
            this.campaign = campaign;
            this.serviceParams = set(this.serviceParams, 'params.campaigns', campaign.id);
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });
        this.handleFileUploadCompletion();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();

        if (this.listenerUpload.subscription && !this.listenerUpload.waitingForUpload) {
            this.listenerUpload.subscription.unsubscribe();
        }

        this.listenerUpload.isDestroyed = true;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private reportToString(report: CampaignReport): string {
        let text = `*${this.translateService.instant('report.label')}*\n`;

        if (report.campaign) {
            text += `${this.translateService.instant('campaign.label')}: `;
            text += `${report.campaign.name} \n`;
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

    private handleFileUploadCompletion(): void {
        this.listenerUpload.subscription = this.invianUploadingService.uploadFinished$.subscribe((fileUploaded) => {
            if (!fileUploaded) return;

            if (fileUploaded.id === this.listenerUpload.route) {
                this.serviceParams = cloneDeep(this.serviceParams);
            }

            this.listenerUpload.waitingForUpload = false;

            if (this.listenerUpload.isDestroyed) {
                this.listenerUpload.subscription?.unsubscribe();
                return;
            }
        });
    }

    private updateFile(data: any, formGroup: FormGroup): void {
        this.reportsLoading.add(data.id);

        const params = {
            name: formGroup.controls['name'].value ?? data.name,
        };
        this.campaignService.editReportLog(data.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
                this.reportsLoading.delete(data.id);
            },
            error: () => {
                this.reportsLoading.delete(data.id);
            },
        });
    }

    private uploadFiles(formGroups: FormGroup[]): void {
        if (formGroups.length === 0) return;

        const formDatas: FormData[] = [];
        formGroups.forEach((formGroup) => {
            formDatas.push(this.prepareArtForm(formGroup));
        });

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = {
            route: '/client/report',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#reports',
        };
    }

    private prepareArtForm(art: FormGroup): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('file', artValue.file);
        formData.append('name', artValue.name || Files.getFilename(artValue.file.name));
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));
        formData.append('campaign_id', this.campaign!.id.toString());

        return formData;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public copyToClipboard(row: CampaignReport): void {
        this.clipboard.copy(this.reportToString(row));
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    /**
     * Deletes a report log.
     * @param data Optional data to be passed to the method.
     */
    public deleteReport(data?: any): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.reportsLoading.add(data.id);

                    this.campaignService.deleteReportLog(data.id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.serviceParams = cloneDeep(this.serviceParams);
                            this.reportsLoading.delete(data.id);
                        },
                        error: () => {
                            this.reportsLoading.delete(data.id);
                        },
                    });
                }
            });
    }

    public onPublish(id: number, value: boolean): void {
        const params = {
            is_published: value,
        };
        this.campaignService.editReportLog(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public addFilesForClient(): void {
        if (this.profileService.profile.client?.id === 102) {
            this.matDialog
                .open(AddFileDialogCustomComponent, {
                    maxWidth: '750px',
                    width: '100%',
                    autoFocus: false,
                    disableClose: true,
                    data: {
                        campaignId: this.campaign!.id,
                    },
                })
                .afterClosed()
                .subscribe((response) => {
                    if (response) {
                        this.serviceParams = cloneDeep(this.serviceParams);
                    }
                });
        } else {
            this.openDialogToAddFiles();
        }
    }

    /**
     * Opens a dialog to add files.
     * @param data Optional data to pass to the dialog.
     */
    public openDialogToAddFiles(data?: any): void {
        const dialogRef = this.matDialog.open(AddFileDialogComponent, {
            maxWidth: '750px',
            width: '100%',
            data: data,
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((response: FormGroup[] | undefined) => {
            if (isNil(response)) {
                return;
            }

            if (data) {
                this.updateFile(data, response[0]);
            } else {
                this.uploadFiles(response);
            }
        });
    }

    public openFile(row: CampaignReport): void {
        if (!row.url) return;
        Files.open(BaseUrl.format(row.url));
    }

    public openSendEmailDialog(row: CampaignReport): void {
        if (!this.campaign) return;
        this.matDialog.open(EmailDialogComponent, {
            data: {
                reportId: row.id,
                campaign: this.campaign,
            },
            width: '100%',
            maxWidth: '600px',
        });
    }

    public getStatus(data: Log): string {
        if (data.is_published) {
            return 'public';
        }

        if (data.finalized?.at) {
            return 'private';
        }

        return 'error';
    }

    public onTotalChange(total: number): void {
        this.reportsLength = total;
        this.campaignService.setCampaignSettingsByKey('fullfilled.reports', this.reportsLength);
    }
}
