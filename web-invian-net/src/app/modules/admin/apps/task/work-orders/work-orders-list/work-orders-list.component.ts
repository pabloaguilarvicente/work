/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { WorkOrdersActivitiesService } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.service';
import { WorkOrder } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { WorkOrdersService } from '@modules/admin/apps/task/work-orders/work-orders.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { chain } from 'lodash';
import { assign, isNil, set } from 'lodash-es';
import { finalize } from 'rxjs';

interface Filters {
    ranges?: DateRange<string>;
    status?: string;
    cities?: number;
    element_types?: string;
    unit_types?: number;
}

@Component({
    selector: 'app-work-orders-list',
    templateUrl: './work-orders-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianFilterDateComponent,
        InvianNumbersPipe,
        InvianProgressBarComponent,
    ],
})
export class WorkOrdersListComponent implements OnInit, AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public selectedFilters: Filters = {};
    public dataSource: WorkOrder[] = [];
    public loading = true;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public workOrdersLoading = new Map<number, boolean>();
    public workOrderCampaigns = new Map<number, Campaign | null>();
    public workOrdersPercentage = new Map<number, { finalized: number; total: number }>();
    public workOrdersPercentageLoading = false;

    public settingsStatusFilter: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'pending',
                name: 'pending.label',
            },
            {
                key: 'canceled',
                name: 'cancelled.label',
            },
            {
                key: 'finalized',
                name: 'finalized.label',
            },
        ],
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'tasks',
            label: 'task.label',
            cleanable: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row) => {
                    let caption = '';

                    if (row.unit_types > 0) {
                        caption += row.unit_types + ' ' + this.translateService.instant('unit_types.label');
                    }

                    if (row.unit_types > 0 && row.activities > 0) {
                        caption += ' | ';
                    }

                    if (row.activities > 0) {
                        caption += row.activities + ' ' + this.translateService.instant('activities.label');
                    }

                    return caption;
                },
                tooltip: (row) => {
                    return row.activities === 0 || row.unit_types === 0
                        ? this.translateService.instant('work_orders.no_unit_types_or_activities')
                        : null;
                },
                disable: (row) => {
                    return row.activities === 0 || row.unit_types === 0 ? true : false;
                },
            },
            dataSource: [],
        },
        {
            type: 'fast',
            filter: 'status',
            label: 'status.label',
            cleanable: true,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'pending',
                    name: 'pending.label',
                },
                {
                    key: 'canceled',
                    name: 'cancelled.label',
                },
                {
                    key: 'finalized',
                    name: 'finalized.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'element_types',
            label: 'element_type.label',
            cleanable: true,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'static',
                    name: 'static.label',
                },
                {
                    key: 'digital',
                    name: 'digital.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'generated_by',
            label: 'created_by.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'user.id',
                avatar: 'avatar_url',
                labels: (row) => `${row.name} ${row.lastname}`,
                captions: 'email',
            },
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
            type: 'fast',
            filter: 'finalized_by',
            label: 'finalized.by',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'user.id',
                avatar: 'avatar_url',
                labels: (row) => `${row.name} ${row.lastname}`,
                captions: 'email',
            },
            serviceParams: {
                route: 'persons',
                params: {
                    fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                    contains: { fields: ['fullname', 'email'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
    ];

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'generated.name', label: 'created_finalized_by' },
            cell: 'generated.name',
            type: 'avatars',
            sortable: true,
            hide: { label: 'created_finalized_by', visible: true },
            settings: {
                avatars: (row) => {
                    const users = [];

                    if (row.generated) {
                        users.push({
                            id: row.generated.id,
                            name: row.generated.name,
                            lastname: row.generated.lastname,
                            avatar_url:
                                row.generated.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.generated.avatar_url,
                        });
                    }

                    if (row.finalized) {
                        users.push({
                            id: row.finalized.id,
                            name: row.finalized.name,
                            lastname: row.finalized.lastname,
                            avatar_url:
                                row.finalized.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.finalized.avatar_url,
                        });
                    }

                    return users;
                },
            },
        },
        {
            header: { key: 'code', label: 'code.label' },
            cell: 'code',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type_element', label: 'element_type.label' },
            cell: 'unit.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'start_date.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'start_date.label', visible: true },
        },
        {
            header: { key: 'finalized.at', label: 'end_date.label' },
            cell: 'finalized',
            type: 'template',
            sortable: true,
            hide: { label: 'end_date.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'percentage', label: 'work_orders.activities_progress' },
            cell: 'percentage',
            type: 'template',
            sortable: false,
            hide: { label: 'work_orders.activities_progress', visible: false },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'priority',
            sortable: true,
            hide: { label: 'priority.label', visible: true },
        },
        {
            header: { key: 'campaigns_id', label: 'campaigns.label' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'campaign.label', visible: false },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private workOrdersService: WorkOrdersService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private translateService: TranslateService,
        private invianFiltersService: InvianFiltersService,
        public pageSizeService: PageSizeService,
        private taskService: TaskService,
        private workOrdersActivitiesService: WorkOrdersActivitiesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getTasks();
    }

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getWorkOrders();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTasks(): void {
        const params = {
            fields: ['id', 'name', 'activities', 'unit_types'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.taskService.getTasksActivities(params).subscribe({
            next: (response) => {
                response.data.forEach((item: any) => {
                    item.unit_types = item.unit_types?.length || 0;
                    item.activities = item.activities?.length || 0;
                });

                this.filterColumns.find((column) => column.filter === 'tasks')!.dataSource = chain(response.data)
                    .orderBy(['activities', 'unit_types'], ['desc', 'desc'])
                    .sortBy((item: any) => (item.unit_types === 0 || item.activities === 0 ? 1 : 0))
                    .value();
            },
        });
    }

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

        this.selectedFilters = savedFilters.selectedFilters ?? this.selectedFilters;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private closeWorkOrder(row: WorkOrder): void {
        this.workOrdersLoading.set(row.id, true);

        this.workOrdersService.editWorkOrder({ status: 'finalized' }, row.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.workOrdersLoading.delete(row.id);
                this.getWorkOrders();
            },
            error: () => {
                this.workOrdersLoading.delete(row.id);
            },
        });
    }

    private getWorkOrders(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.workOrdersService.getCustomWorkOrders(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['code', 'unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            type_licences: 'all',
        };

        const params = setParams(defaultParams, this.selectedFilters);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('selectedFilters', this.selectedFilters);

        return params;
    }

    private getWorkOrderCampaigns(): void {
        if (!this.columns.find((column) => column.header.key === 'campaigns_id')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        const missingIds = this.dataSource.map((item) => item.id).filter((id) => !this.workOrderCampaigns.has(id));

        if (missingIds.length === 0) return;

        const params = {
            fields: ['id', 'campaign.id', 'campaign.name'],
            work_orders: missingIds,
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.workOrdersService.getWorkOrderCampaigns(params).subscribe({
            next: (response) => {
                const returnedIds = new Set(response.data.map((item) => item.id));

                response.data.forEach((item) => {
                    this.workOrderCampaigns.set(item.id, item.campaign);
                });

                missingIds.forEach((id) => {
                    if (!returnedIds.has(id)) {
                        this.workOrderCampaigns.set(id, null);
                    }
                });
            },
        });
    }

    private getWorkOrdersPercentage(): void {
        if (!this.columns.find((column) => column.header.key === 'percentage')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        this.workOrdersPercentage.clear();
        this.workOrdersPercentageLoading = true;

        const params = {
            fields: ['value', 'status', 'order'],
            work_orders: this.dataSource.map((item) => item.id),
            paginate: false,
        };
        this.workOrdersActivitiesService.getActivities(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    const orderId = item.order.id;
                    const current = this.workOrdersPercentage.get(orderId) ?? { finalized: 0, total: 0 };
                    current.total++;

                    if (item.status === 'finalized' || !isNil(item.value)) {
                        current.finalized++;
                    }

                    this.workOrdersPercentage.set(orderId, current);
                });

                this.workOrdersPercentageLoading = false;
            },
            error: () => {
                this.workOrdersPercentageLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onRangeDatesChange(value: DateRange<Date> | null) {
        if (!value) {
            set(this.selectedFilters, 'ranges', null);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01) + DateFormat.START_HOUR,
                end: Dates.format(value.end, DateFormat.DATE_01) + DateFormat.END_HOUR,
            };

            set(this.selectedFilters, 'ranges', ranges);
        }

        this.getWorkOrders(true);
    }

    public getSelection(value: Filters): void {
        assign(this.selectedFilters, value);
        this.getWorkOrders(true);
    }

    public getSearch(value: string | null): void {
        this.search = value;
        this.getWorkOrders(true);
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getWorkOrders(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        this.getWorkOrderCampaigns();

        this.getWorkOrdersPercentage();
    }

    public onSelectRow(id: number): void {
        this.router.navigate(['apps/task/work-orders/details', id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getWorkOrders();
    }

    public deleteItem(row: WorkOrder): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.workOrdersLoading.set(row.id, true);
                    this.workOrdersService.deleteWorkOrder(row.id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.workOrdersLoading.delete(row.id);
                            this.getWorkOrders();
                        },
                        error: () => {
                            this.workOrdersLoading.delete(row.id);
                        },
                    });
                }
            });
    }

    public onCloseWorkOrder(row: WorkOrder): void {
        this.invianConfirmation
            .ensureAction()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.closeWorkOrder(row);
                }
            });
    }

    public goToCampaign(row: WorkOrder): void {
        this.router.navigate(['cms/campaigns/details/' + this.workOrderCampaigns.get(row.id)?.id]);
    }

    public addItem(): void {
        this.router.navigate(['apps/task/work-orders/creation']);
    }

    public onCopy(data: WorkOrders): void {
        this.translateService
            .get([
                'work_order.label',
                'status.label',
                'created_by.label',
                'code.label',
                'start_date.label',
                'end_date.label',
                'priority.label',
                data.status + '.label',
                data.priority + '.label',
            ])
            .pipe(finalize(() => this.invianMessages.success('copy_to_clipboard.label')))
            .subscribe((resp: Record<string, string>) => {
                this.clipboard.copy(
                    `*${resp['work_order.label']}*\n` +
                        `${resp['status.label']}: ${resp[data.status + '.label']}\n` +
                        `${resp['created_by.label']}: ${data.generated?.name} ${data.generated?.lastname}\n` +
                        `${resp['code.label']}: ${data.code}\n` +
                        `${resp['start_date.label']}: ${data.start_date ?? ''}\n` +
                        `${resp['end_date.label']}: ${data.finalized?.at ?? data.canceled?.at ?? ''}\n` +
                        `${resp['priority.label']}: ${resp[data.priority + '.label']}`
                );
            });
    }

    public getPaginatedDataSource(data: any): void {
        if (data.length === 0) return;

        this.getWorkOrdersPercentage();
        this.getWorkOrderCampaigns();
    }
}
