/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { EmailDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/reports/email-dialog/email-dialog.component';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { FiltersDialogComponent } from '@modules/admin/dashboard/reports-log/reports-log-list/filters-dialog/filters-dialog.component';
import { ReportDownloadsComponent } from '@modules/admin/dashboard/reports-log/reports-log-list/report-downloads/report-downloads.component';
import { ReportUploadComponent } from '@modules/admin/dashboard/reports-log/reports-log-list/report-upload/report-upload.component';
import { Log } from '@modules/admin/dashboard/reports-log/reports-log.model';
import { ReportsLogsService } from '@modules/admin/dashboard/reports-log/reports-log.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { subYears } from 'date-fns';
import { cloneDeep, get, merge, set } from 'lodash-es';
import { finalize } from 'rxjs';

interface Filters {
    campaign?: boolean;
    publish?: boolean;
    services?: number[];
    advertisers?: number;
    users?: number[];
    campaigns?: number;
}

@Component({
    selector: 'app-reports-log-list',
    templateUrl: './reports-log-list.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        TranslateModule,
        MatTooltipModule,
        MatIconModule,
        MatButtonModule,
        MatMenuModule,
        InvianCallbackPipe,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianFilterDateComponent,
        InvianHideOptionComponent,
        InvianOrderOptionComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
    ],
})
export class ReportsLogListComponent {
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'created_by.name', label: 'created_by.label' },
            cell: 'created_by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.created_by) return null;
                    return row.created_by.name + ' ' + row.created_by.lastname;
                },
                avatar: (row) => {
                    if (!row.created_by) return null;
                    return {
                        id: row.created_by.id,
                        name: row.created_by.name,
                        lastname: row.created_by.lastname,
                        avatar_url:
                            row.created_by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.created_by.avatar_url,
                    };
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
            header: { key: 'template.name', label: 'template.label' },
            cell: 'template.name',
            type: 'text',
            sortable: true,
            hide: { label: 'template.label', visible: true },
        },
        {
            header: { key: 'service.name', label: 'app.label' },
            cell: 'service.name',
            type: 'text',
            sortable: true,
            hide: { label: 'app.label', visible: true },
        },
        {
            header: { key: 'faces', label: 'details.label' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'details.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'filters', label: 'filters.details' },
            cell: 'filter',
            type: 'template',
            sortable: false,
            hide: { label: 'filters.details', visible: true },
        },
        {
            header: { key: 'type', label: 'file.label' },
            cell: '',
            type: 'template',
            sortable: true,
            hide: { label: 'file.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: '',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: false },
        },
        {
            header: { key: 'privacity', label: 'privacity.label' },
            cell: [{ value: 'is_published' }, { value: 'finished_at' }],
            type: 'template',
            sortable: false,
            hide: { label: 'privacity.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'reports/logs',
        params: {
            contains: { fields: ['name'] },
            start: `${Dates.format(subYears(new Date(), 1), DateFormat.DATE_01)}${
                DateFormat.START_HOUR
            }${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATE_01)}${DateFormat.END_HOUR}${Dates.getTimeZone()}`,
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'campaigns',
            label: 'campaigns.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row?.contract_code})` : ''),
                captions: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return '';

                    return `${Dates.formatRange({
                        start: new Date(row.start_date + DateFormat.START_HOUR),
                        end: new Date(row.finish_date + DateFormat.END_HOUR),
                    })} | ${this.translateService.instant('integrations.' + row.origin)}`;
                },
                status: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return null;

                    const today = new Date();
                    const start = new Date(row.start_date + DateFormat.START_HOUR);
                    const end = new Date(row.finish_date + DateFormat.END_HOUR);

                    if (today > end) {
                        return 'gray';
                    }

                    if (today > start && today < end) {
                        return 'success';
                    }

                    return 'slate';
                },
                tooltip: (row: Campaign | null) =>
                    !row?.start_date || !row?.finish_date
                        ? this.translateService.instant('campaign.without_date_range')
                        : null,
                disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
            },
            serviceParams: {
                route: 'campaigns',
                params: {
                    fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date', 'origin'],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                    paginate: true,
                    type: 'all',
                },
            },
        },
        {
            type: 'fast',
            filter: 'advertisers',
            label: 'advertisers.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: Advertiser | null) => {
                    if (row?.is_agency) {
                        return this.translateService.instant('agency.media');
                    } else {
                        return row?.agency
                            ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                            : this.translateService.instant('advertiser.label');
                    }
                },
                settings: {
                    image: {
                        value: 'icon_url',
                        hidden: (row: Advertiser | null) => !row?.icon_url,
                    },
                    icon: {
                        value: (row: Advertiser | null) =>
                            row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                        hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                    },
                },
                tooltip: (row: Advertiser | null) =>
                    !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
                disable: (row: Advertiser | null) => !row?.enabled,
            },
            serviceParams: {
                route: 'advertisers',
                params: {
                    fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: true,
                    type: 'all',
                },
            },
        },
        {
            type: 'fast',
            filter: 'users',
            label: 'created_by.label',
            fieldConfig: {
                value: 'user.id',
                avatar: 'avatar_url',
                labels: (row) => `${row.name} ${row.lastname}`,
                captions: 'email',
            },
            searchable: true,
            cleanable: true,
            multiple: true,
            serviceParams: {
                route: 'persons',
                params: {
                    fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                    contains: { fields: ['fullname', 'email'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
        {
            type: 'advanced',
            filter: 'campaign',
            label: 'campaign.with_without',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: false,
            cleanable: true,
            multiple: false,
            dataSource: [
                {
                    id: true,
                    name: 'campaigns.with',
                },
                {
                    id: false,
                    name: 'campaigns.without',
                },
            ],
        },
        {
            type: 'advanced',
            filter: 'publish',
            label: 'published.label',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: false,
            cleanable: true,
            multiple: false,
            dataSource: [
                {
                    id: true,
                    name: 'yes.label',
                },
                {
                    id: false,
                    name: 'no.label',
                },
            ],
        },
        {
            type: 'advanced',
            filter: 'services',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            label: 'apps.label',
            placeholder: 'apps.select',
            searchable: true,
            cleanable: true,
            multiple: true,
            dataSource: this.profileService.profile.client?.services,
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private reportsLogsService: ReportsLogsService,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params', {
                    ...this.serviceParams.params,
                    start: undefined,
                    end: undefined,
                })
            );
        } else {
            const params = cloneDeep(
                merge(this.serviceParams.params, {
                    start: `${Dates.format(value.start, DateFormat.DATE_01)}${
                        DateFormat.START_HOUR
                    }${Dates.getTimeZone()}`,
                    end: `${Dates.format(value.end, DateFormat.DATE_01)}${DateFormat.END_HOUR}${Dates.getTimeZone()}`,
                })
            );
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params', params));
        }
    }

    public getSelection($event: Filters) {
        const custom = cloneDeep(this.serviceParams);
        set(custom, 'params.campaign', $event['campaign']);
        set(custom, 'params.publish', $event['publish']);
        set(custom, 'params.services', $event['services']);
        set(custom, 'params.advertisers', $event['advertisers']);
        set(custom, 'params.users', $event['users']);
        set(custom, 'params.campaigns', $event['campaigns']);
        this.serviceParams = cloneDeep(custom);
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    public publish(log: Log, value: boolean): void {
        if (value) {
            this.invianConfirmation
                .ensureReportPublish()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        const params = {
                            is_published: value,
                        };
                        this.reportsLogsService.editReportLog(log.id, params).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response.message);
                                this.serviceParams = cloneDeep(this.serviceParams);
                            },
                        });
                    }
                });
        } else {
            this.invianConfirmation
                .ensureReportUnpublish()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        const params = {
                            is_published: value,
                        };
                        this.reportsLogsService.editReportLog(log.id, params).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response.message);
                                this.serviceParams = cloneDeep(this.serviceParams);
                            },
                        });
                    }
                });
        }
    }

    public send(log: Log): void {
        const campaing = {
            ...log.campaign,
            advertiser: log.advertiser,
        };
        this.matDialog.open(EmailDialogComponent, {
            data: {
                reportId: log.id,
                campaign: campaing,
            },
        });
    }

    public copyToClipboard(log: Log): void {
        this.translateService
            .get(['report.label', 'advertiser.label', 'campaign.label', 'app.label', 'created_date.label'])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    log.name ? `*${resp['report.label']}: ${log.name}*\n` : `*${resp['report.label']}*\n`,
                    log.advertiser ? `${resp['advertiser.label']}: ${get(log, 'advertiser.name', '')}\n` : '',
                    log.campaign ? `${resp['campaign.label']}: ${get(log, 'campaign.name', '')}\n` : '',
                    log.service ? `${resp['app.label']}: ${get(log, 'service.name', '')}\n` : '',
                    `Url: ${BaseUrl.format(log.url)}\n`,
                    `${resp['created_date.label']}: ${Dates.format(log.created_at, DateFormat.DATETIME_06)}`,
                ].join('');
                this.clipboard.copy(message);
            });
    }

    public download(log: Log): void {
        Files.open(BaseUrl.format(log.url));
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

    public openDialog(log: Log): void {
        const filters = log.summary?.filters;
        set(filters as any, 'timestamp', log.summary?.timestamp);

        this.matDialog.open(FiltersDialogComponent, {
            width: '100%',
            maxWidth: '375px',
            data: filters,
        });
    }

    public openDialogReportDownloads(log: Log): void {
        this.matDialog.open(ReportDownloadsComponent, {
            width: '100%',
            maxWidth: '475px',
            data: log,
        });
    }

    public openDialogToAddFiles(): void {
        const dialogRef = this.matDialog.open(ReportUploadComponent, {
            maxWidth: '100%',
            width: '800px',
        });

        dialogRef.afterClosed().subscribe((data) => {
            if (data) {
                this.serviceParams = cloneDeep(this.serviceParams);
                return;
            }
        });
    }
}
