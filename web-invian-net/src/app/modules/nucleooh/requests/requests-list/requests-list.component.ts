import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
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
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtObserveDialogComponent } from '@shared/components/art-observe-dialog/art-observe-dialog.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { format } from 'date-fns';
import { isNull, merge, orderBy, set } from 'lodash-es';
import { finalize } from 'rxjs';

interface Filters {
    ranges?: DateRange<string>;
    clients?: number;
    type?: string;
    status?: string;
    is_campaign?: boolean;
}

@Component({
    selector: 'app-requests-list',
    templateUrl: './requests-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatProgressSpinner,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        InvianSearchOptionComponent,
        InvianCallbackPipe,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianNumbersPipe,
    ],
})
export class RequestsListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: false }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public filtersSelected: Filters = {};
    public mediaOwners = this.clientsService.getNucleoohClients().requests;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public noRequests = false;
    public dataSource: NucleoohRequest[] = [];

    public loading = {
        table: true,
        request: new Set<number>(),
    };

    public chartData: {
        status: string;
        total: number;
    }[] = [];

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
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: true,
            hide: { label: 'media_owner.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'arts', label: 'arts.label' },
            cell: 'arts',
            type: 'text',
            sortable: false,
            hide: { label: 'arts.label', visible: true },
        },
        {
            header: { key: 'faces', label: 'faces.label' },
            cell: 'faces',
            type: 'text',
            sortable: false,
            hide: { label: 'faces.label', visible: true },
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
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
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
            filter: 'clients',
            label: 'media_owner.label',
            cleanable: true,
            multiple: false,
            searchable: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            dataSource: this.mediaOwners,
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
                    id: 'approval_art',
                    name: 'requests.type.approval_art',
                },
                {
                    id: 'approval_campaign',
                    name: 'requests.type.approval_campaign',
                },
                {
                    id: 'quote',
                    name: 'requests.type.quote',
                },
                {
                    id: 'business_proposal',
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
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private requestsService: NucleoohRequestsService,
        private translateService: TranslateService,
        private matDialog: MatDialog,
        private clientsService: ClientsService,
        private reportsService: ReportsService,
        private invianFiltersService: InvianFiltersService,
        public pageSizeService: PageSizeService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngAfterViewInit(): void {
        if (this.mediaOwners.length > 0) {
            this.recoverFilters();
            this.getRequests(false, true);
            this.getChartData();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Recover filters from filter service
     */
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

    private getRequests(reloadPagination?: boolean, firstRequest = false): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.table = true;

        this.requestsService.getRequests(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading.table = false;

                if (firstRequest && Object.values(this.filtersSelected).every((value) => isNull(value))) {
                    this.noRequests = response.meta.total === 0;
                }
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

        const value = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('filtersSelected', this.filtersSelected);

        return value;
    }

    private getChartData() {
        this.requestsService.getRequestsStatus(this.filtersSelected).subscribe({
            next: (response) => {
                const order = ['pending', 'approved', 'observed', 'rejected'];
                this.chartData = orderBy(response.data, (item) => order.indexOf(item.status));
            },
        });
    }

    private editRequest(request: NucleoohRequest, data: Partial<NucleoohRequest>): void {
        this.requestsService.editRequest(request.id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.loading.request.delete(request.id);
                request.status = response.data.status;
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

    public getBackgroundColorStatus(status: string) {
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

    public onRangeDatesChange(range: DateRange<Date> | null) {
        if (!range) {
            set(this.filtersSelected, 'ranges', null);
        } else {
            const ranges = {
                start: format(range.start, DateFormat.DATE_01) + DateFormat.START_HOUR + Dates.getTimeZone(),
                end: format(range.end, DateFormat.DATE_01) + DateFormat.END_HOUR + Dates.getTimeZone(),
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
        this.router.navigate(['nucleooh/requests/details', id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getRequests();
    }

    public onApprovedCampaign(request: NucleoohRequest): void {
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

    public onRejectCampaign(request: NucleoohRequest): void {
        this.loading.request.add(request.id);

        const dialogRef = this.matDialog.open(ArtObserveDialogComponent, {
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
                observation: result,
            });
        });
    }

    public goToCampaign(request: NucleoohRequest) {
        this.router.navigate(['nucleooh/campaigns/details/' + request.campaigns_id_ref]);
    }

    public generateReport(data: NucleoohRequest): void {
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

        this.reportsService.createNucleoohReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.loading.request.delete(data.id);
            },
            error: () => {
                this.loading.request.delete(data.id);
            },
        });
    }

    public onCopy(data: NucleoohRequest): void {
        this.translateService
            .get([
                'request.label',
                'status.label',
                'created_by.label',
                'name.label',
                'media_owner.label',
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
                        `${resp['media_owner.label']}: ${data.client?.name}\n` +
                        `${resp['start_date.label']}: ${data.start_date}\n` +
                        `${resp['end_date.label']}: ${data.finish_date}\n` +
                        `${resp['arts.label']}: ${data.arts}\n` +
                        `${resp['faces.label']}: ${data.faces}\n` +
                        `${resp['type.label']}: ${resp['requests.type.' + data.type]}`
                );
            });
    }

    public openDialogToDelete(data: NucleoohRequest): void {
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
