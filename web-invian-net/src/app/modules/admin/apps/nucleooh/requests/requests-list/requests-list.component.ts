import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent, REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { NucleoohNotificationsService } from '@modules/admin/apps/nucleooh/requests/requests-elements/notifications/notifications.service';
import { ConvertDialogComponent } from '@modules/admin/apps/nucleooh/requests/requests-list/dialogs/convert-dialog/convert-dialog.component';
import { ObserveDialogComponent } from '@modules/admin/apps/nucleooh/requests/requests-list/dialogs/observe-dialog/observe-dialog.component';
import { RejectDialogComponent } from '@modules/admin/apps/nucleooh/requests/requests-list/dialogs/reject-dialog/reject-dialog.component';
import { Request, RequestChartData, RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { GeneralSettingsNucleoohService } from '@modules/admin/apps/nucleooh/settings/general/general.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { Profile } from '@shared/models/profile.models';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { forIn, get, groupBy, map, merge, orderBy, set } from 'lodash-es';
import { finalize } from 'rxjs';

interface Filters {
    ranges?: DateRange<string>;
    advertisers?: number;
    type?: string;
    status?: string;
    is_campaign?: boolean;
}

@Component({
    selector: 'app-requests-list',
    templateUrl: 'requests-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        RouterLink,
        LowerCasePipe,
        MatPaginatorModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatBadgeModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianProgressDateComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianExportComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class RequestsListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private person!: Profile;
    private search: string | null = '';

    public filtersSelected: Filters = {};
    public dataSource: Request[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public chartData: RequestChartData[] = [];
    public notifications = new Map<number, number>();

    public loading = {
        table: true,
        request: new Set<number>(),
    };

    public approvalPermissions: Record<string, boolean> = {
        approval_art: false,
        approval_campaign: false,
        quote: false,
        business_proposal: false,
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'generated.name', label: 'created_by.label' },
            cell: 'generated.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.generated) return null;
                    return row.generated.name + ' ' + row.generated.lastname;
                },
                avatar: (row) => {
                    if (!row.generated) return null;
                    return {
                        id: row.generated.id,
                        name: row.generated.name,
                        lastname: row.generated.lastname,
                        avatar_url:
                            row.generated.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.generated.avatar_url,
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
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'campaigns_id_ref', label: 'conversion.label' },
            cell: 'campaigns_id_ref',
            type: 'template',
            sortable: true,
            hide: { label: 'conversion.label', visible: true },
        },
        {
            header: { key: 'arts', label: 'arts.label' },
            cell: 'arts',
            type: 'text',
            sortable: true,
            hide: { label: 'arts.label', visible: true },
        },
        {
            header: { key: 'faces', label: 'faces.label' },
            cell: 'faces',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'notifications', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'notifications.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'advertisers',
            label: 'advertiser.label',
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
            filter: 'type',
            label: 'requests.type.label',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: false,
            cleanable: true,
            multiple: false,
            dataSource: [
                {
                    id: RequestType.APPROVAL_ART,
                    name: 'requests.type.approval_art',
                },
                {
                    id: RequestType.APPROVAL_CAMPAIGN,
                    name: 'requests.type.approval_campaign',
                },
                {
                    id: RequestType.QUOTE,
                    name: 'requests.type.quote',
                },
                {
                    id: RequestType.BUSINESS_PROPOSAL,
                    name: 'requests.type.business_proposal',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'status',
            label: 'status.label',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: false,
            cleanable: true,
            multiple: false,
            dataSource: [
                {
                    id: 'pending',
                    name: 'pending.label',
                },
                {
                    id: 'approved',
                    name: 'approved.label',
                },
                {
                    id: 'rejected',
                    name: 'rejected.label',
                },
                {
                    id: 'observed',
                    name: 'observed.label',
                },
                {
                    id: 'expired',
                    name: 'expired.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'is_campaign',
            label: 'converted.label',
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
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        public pageSizeService: PageSizeService,
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private profileService: ProfileService,
        private requestsService: RequestsService,
        private translateService: TranslateService,
        private matDialog: MatDialog,
        private invianFiltersService: InvianFiltersService,
        private generalSettingsNucleoohService: GeneralSettingsNucleoohService,
        private reportsService: ReportsService,
        private nucleoohNotificationsService: NucleoohNotificationsService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getPersonData();
        this.getSettingsNucleooh();
        this.getRequests();
        this.getChartData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getPersonData(): void {
        this.person = this.profileService.profile;
    }

    private getSettingsNucleooh(): void {
        this.generalSettingsNucleoohService.getSettings().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    const approval_categories = get(response.data[0], 'options.requests.approval_categories');

                    const personCategoriesIds = map(this.person.categories, (category) => category.id);

                    forIn(approval_categories, (value: number[], key) => {
                        if (value?.length > 0) {
                            this.approvalPermissions[key] = personCategoriesIds.includes(value[0]);
                        }
                    });
                }
            },
        });
    }

    private getChartData(): void {
        this.requestsService.getRequestsStatus(this.filtersSelected).subscribe({
            next: (response) => {
                const order = ['pending', 'approved', 'observed', 'rejected'];
                this.chartData = orderBy(response.data, (item) => order.indexOf(item.status));
            },
        });
    }

    private getRequests(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.table = true;

        this.requestsService.getRequests(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading.table = false;
                this.getNucleoohNotifications();
            },
            error: () => {
                this.loading.table = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('filtersSelected', this.filtersSelected);

        return params;
    }

    private getNucleoohNotifications(): void {
        const params = {
            requests: this.dataSource.map((request) => request.id),
            read: false,
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.nucleoohNotificationsService.getNucleoohNotifications(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    const grouped = groupBy(response.data, (item) => item.notification.data.request.id);

                    forIn(grouped, (value, key) => {
                        this.notifications.set(parseInt(key), value.length);
                    });
                }
            },
        });
    }

    private editRequest(request: Request, data: Partial<Request>): void {
        this.requestsService.editRequest(request.id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.loading.request.delete(request.id);
                request.status = response.data.status;

                this.getNucleoohNotifications();
            },
            error: () => {
                this.loading.request.delete(request.id);
            },
        });
    }

    private onDeleteRow(id: number): void {
        this.requestsService.deleteRequest(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getRequests(true);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value;
        this.getRequests(true);
    }

    public getBackgroundColorStatus(status: string): string {
        switch (status) {
            case 'pending':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'rejected':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'observed':
                return 'bg-warning-50 text-warning-800 dark:bg-white dark:bg-opacity-5 dark:text-warning-500';
            case 'approved':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'expired':
                return 'bg-slate-700 text-gray-100 dark:bg-white dark:bg-opacity-5 dark:text-slate-500';
            default:
                return '';
        }
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.filtersSelected, 'ranges', null);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01) + DateFormat.START_HOUR + Dates.getTimeZone(),
                end: Dates.format(value.end, DateFormat.DATE_01) + DateFormat.END_HOUR + Dates.getTimeZone(),
            };

            set(this.filtersSelected, 'ranges', ranges);
        }

        this.getRequests(true);
        this.getChartData();
    }

    public getSelection(value: Filters): void {
        merge(this.filtersSelected, value);
        this.getRequests(true);
        this.getChartData();
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getRequests(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    public onSelectRow(id: number): void {
        this.router.navigate(['apps/nucleooh/requests/details', id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getRequests();
    }

    public onConvertToCampaign(request: Request): void {
        if (!this.approvalPermissions[request.type]) {
            this.invianConfirmation.withoutPermission();
            return;
        }

        this.matDialog
            .open(ConvertDialogComponent, {
                width: '100%',
                maxWidth: '375px',
                autoFocus: false,
                disableClose: true,
                data: request,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result) this.getRequests();
            });
    }

    public onApprovedRequest(request: Request): void {
        if (!this.approvalPermissions[request.type]) {
            this.invianConfirmation.withoutPermission();
            return;
        }

        this.loading.request.add(request.id);

        this.invianConfirmation
            .ensureAction({
                title: 'ensure_action.label',
                template: [
                    {
                        label: 'strong',
                        text: '',
                    },
                    {
                        label: 'span',
                        text: 'requests.approve.information',
                    },
                ],
                icon: {
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'warning',
                },
                actions: {
                    confirm: { show: true, label: 'approve.label', color: 'primary' },
                    cancel: { show: true, label: 'cancel.label' },
                },
                dismissible: true,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result !== 'confirmed') {
                    this.loading.request.delete(request.id);
                    return;
                }

                this.editRequest(request, {
                    status: ProcessStatus.APPROVED,
                });
            });
    }

    public onRejectRequest(request: Request): void {
        if (!this.approvalPermissions[request.type]) {
            this.invianConfirmation.withoutPermission();
            return;
        }

        this.loading.request.add(request.id);

        const dialogRef = this.matDialog.open(RejectDialogComponent, {
            width: '100%',
            maxWidth: '512px',
            panelClass: 'p-0-dialog',
            autoFocus: false,
        });
        dialogRef.afterClosed().subscribe((result) => {
            if (!result) {
                this.loading.request.delete(request.id);
                return;
            }

            this.editRequest(request, {
                status: ProcessStatus.REJECTED,
                categories_id: result.categories_id,
                observation: result.observation,
            });
        });
    }

    public onObservedRequest(request: Request): void {
        if (!this.approvalPermissions[request.type]) {
            this.invianConfirmation.withoutPermission();
            return;
        }

        this.loading.request.add(request.id);

        const dialogRef = this.matDialog.open(ObserveDialogComponent, {
            width: '100%',
            maxWidth: '512px',
            panelClass: 'p-0-dialog',
            autoFocus: false,
            data: request,
        });
        dialogRef.afterClosed().subscribe((result) => {
            if (!result) {
                this.loading.request.delete(request.id);
                return;
            }

            this.editRequest(request, {
                status: ProcessStatus.OBSERVED,
                categories_id: result.categories_id,
                observation: result.observation,
            });
        });
    }

    public goToCampaign(request: Request): void {
        this.router.navigate(['cms/campaigns/details/' + request.campaigns_id_ref]);
    }

    public generateReport(data: Request): void {
        this.loading.request.add(data.id);

        const params = {
            reference: REPORT_REFERENCES.NUCLEOOH_REQUEST_PDF,
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                filters: {
                    request_id: data.id,
                },
            },
        };

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.loading.request.delete(data.id);
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianConfirmation
                        .queueReport()
                        .afterClosed()
                        .subscribe((result) => {
                            if (result === 'confirmed') {
                                this.router.navigate(['dashboard/reports-log']);
                            }
                        });
                }

                this.loading.request.delete(data.id);
            },
        });
    }

    public onCopy(data: Request): void {
        this.translateService
            .get([
                'request.label',
                'status.label',
                'created_by.label',
                'name.label',
                'advertiser.label',
                'start_date.label',
                'end_date.label',
                'arts.label',
                'faces.label',
                'type.label',
                data.status + '.label',
                'requests.type.' + data.type,
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                this.clipboard.copy(
                    `*${resp['request.label']}*\n` +
                        `${resp['status.label']}: ${resp[data.status + '.label']}\n` +
                        `${resp['created_by.label']}: ${data.generated?.name} ${data.generated?.lastname}\n` +
                        `${resp['name.label']}: ${data.name}\n` +
                        `${resp['advertiser.label']}: ${data.advertiser?.name}\n` +
                        `${resp['start_date.label']}: ${data.start_date}\n` +
                        `${resp['end_date.label']}: ${data.finish_date}\n` +
                        `${resp['arts.label']}: ${data.arts}\n` +
                        `${resp['faces.label']}: ${data.faces}\n` +
                        `${resp['type.label']}: ${resp['requests.type.' + data.type]}`
                );
            });
    }

    public openDialogToDelete(data: Request): void {
        if (data.status !== 'pending') return;

        this.loading.request.add(data.id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.onDeleteRow(data.id);
                }

                this.loading.request.delete(data.id);
            });
    }
}
