/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Ubication } from '@invian/components/google-map/google-map.model';
import { InvianGoogleMapDialogComponent } from '@invian/components/google-map/invian-google-map-dialog/google-map-dialog.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { User } from '@invian/components/user/user.model';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianCapitalizePipe } from '@invian/pipes/capitalize/capitalize.pipe';
import { InvianDatesDifferencePipe } from '@invian/pipes/dates-difference/dates-difference.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TypeElementsData } from '@modules/admin/apps/task//settings/general/general.model';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { WorkOrderResultsService } from '@modules/admin/apps/task/work-order-results/work-order-results.service';
import { WorkOrdersActivity } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.model';
import { WorkOrdersActivitiesService } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.service';
import { WorkOrder } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { WorkOrdersService } from '@modules/admin/apps/task/work-orders/work-orders.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { differenceInDays, differenceInHours, differenceInSeconds, subMonths } from 'date-fns';
import { chain } from 'lodash';
import { cloneDeep, get, uniqBy } from 'lodash-es';
import { finalize } from 'rxjs';

interface TaskActivityCustom {
    id: number;
    name: string;
    unit_types: number;
    activities: number;
}

@Component({
    selector: 'results',
    templateUrl: './results.component.html',
    styleUrls: ['./results.component.scss'],
    imports: [
        AsyncPipe,
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatTableModule,
        MatBadgeModule,
        MatCheckboxModule,
        MatSortModule,
        InvianDatesDifferencePipe,
        InvianDatesPipe,
        InvianCapitalizePipe,
        InvianCallbackPipe,
        TranslateModule,
        InvianUserComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianHideOptionComponent,
        InvianMediaFilesComponent,
        InvianProgressBarComponent,
    ],
})
export class ResultsComponent implements OnInit, AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) sort!: MatSort;

    private workOrderList: WorkOrder[] = [];
    private activitiesId = new Set<string>();

    public dataSource = new MatTableDataSource();
    public resultsLength = 0;
    public displayedColumns: string[] = [];
    public activityColumns: any[] = [];
    public loading = true;
    public lastColumHeader = 'priority';
    public selectedWorkOrders: Set<number> | null = null;
    public selectedTaskActivities = 0;

    public filterGroupControl = new FormGroup({
        search: new FormControl<string | null>(null),
        ranges: new FormGroup({
            start: new FormControl<Date>(subMonths(new Date(), 1)),
            end: new FormControl<Date>(new Date()),
        }),
        finalized_by: new FormControl<number[]>([]),
        tasks: new FormControl<number[] | null>([]),
        cities: new FormControl<number[] | null>([]),
        unit_types: new FormControl<number[]>([]),
        routes: new FormControl<number | null>(null),
        work_orders: new FormControl<number[]>([]),
        selected_work_orders: new FormControl<number[]>([]),
        work_orders_length: new FormControl<number>(0),
        activities_length: new FormControl<number>(0),
    });

    public userFilter: SelectorConfig = {
        fieldConfig: {
            value: 'user.users_id',
            avatar: 'user.avatar_url',
            labels: (row) => `${row.user.name} ${row.user.lastname}`,
            captions: 'group.name',
        },
        serviceParams: {
            route: 'task/groups/users',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'user', 'group'],
                contains: { fields: ['user.name', 'user.lastname', 'group.name'] },
                paginate: false,
            },
        },
    };

    public taskFilter: SelectorConfig<TaskActivityCustom> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                let caption = '';

                if (!row) return caption;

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
                return row?.activities === 0 || row?.unit_types === 0
                    ? this.translateService.instant('work_orders.no_unit_types_or_activities')
                    : null;
            },
            disable: (row) => {
                return row?.activities === 0 || row?.unit_types === 0 ? true : false;
            },
        },
        dataSource: [],
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            searchable: true,
            multiple: true,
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
            filter: 'routes',
            label: 'routes.label',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: true,
            cleanable: true,
            multiple: false,
            serviceParams: {
                route: 'task/custom/routes',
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
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            multiple: true,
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
    ];

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'code', label: 'work_order.short' },
            cell: 'code',
            type: 'template',
            sortable: false,
            hide: { label: 'work_order.short', visible: false },
        },
        {
            header: { key: 'finalized.name', label: 'finalized.by' },
            cell: 'finalized.name',
            type: 'template',
            sortable: false,
            hide: { label: 'finalized.by', visible: false },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: false,
            hide: { label: 'unit.label', visible: false },
        },
        {
            header: { key: 'unit.description', label: 'description.label' },
            cell: 'unit.description',
            type: 'template',
            sortable: false,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'template',
            sortable: false,
            hide: { label: 'address.label', visible: false },
        },
        {
            header: { key: 'started.at', label: 'start_date.label' },
            cell: 'started.at',
            type: 'template',
            sortable: false,
            hide: { label: 'start_date.label', visible: false },
        },
        {
            header: { key: 'finalized.at', label: 'end_date.label' },
            cell: 'finalized.at',
            type: 'template',
            sortable: false,
            hide: { label: 'end_date.label', visible: false },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: false },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'template',
            sortable: false,
            hide: { label: 'priority.label', visible: false },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private workOrdersService: WorkOrdersService,
        private matDialog: MatDialog,
        private workOrdersActivitiesService: WorkOrdersActivitiesService,
        private workOrderResultsService: WorkOrderResultsService,
        private taskService: TaskService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getTasks();
    }

    ngAfterViewInit(): void {
        this.dataSource.sort = this.sort;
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
                const taskActivities = response.data.map((item) => {
                    const task: TaskActivityCustom = {
                        id: item.id,
                        name: item.name,
                        unit_types: item.unit_types?.length || 0,
                        activities: item.activities?.length || 0,
                    };
                    return task;
                });

                this.taskFilter.dataSource = chain(taskActivities)
                    .orderBy(['activities', 'unit_types'], ['desc', 'desc'])
                    .sortBy((item: any) => (item.unit_types === 0 || item.activities === 0 ? 1 : 0))
                    .value();
            },
        });
    }

    private setFilters(): void {
        this.workOrderResultsService.resultsFilters = this.filterGroupControl.value;
    }

    private formatActivities(data: WorkOrder[]): WorkOrder[] {
        data.forEach((item) => {
            if (item.started?.at) {
                item.started.at = Dates.format(item.started.at, DateFormat.DATETIME_01);
            }

            if (item.finalized?.at) {
                item.finalized.at = Dates.format(item.finalized.at, DateFormat.DATETIME_01);
            }

            if (item.canceled?.at) {
                item.canceled.at = Dates.format(item.canceled.at, DateFormat.DATETIME_01);
            }

            item.activities?.forEach((item) => {
                item.activity.type = get(TypeElementsData, item.activity.type);
                switch (item.activity.type.key) {
                    case 'image':
                        if (item?.value) item.value = BaseUrl.format(item?.value);
                        break;
                    case 'pop':
                        if (item?.value) item.value = BaseUrl.format(item?.value);
                        break;
                    case 'gps':
                        if (item?.value) item.value = [Number(item.value[0]), Number(item.value[1])];
                        break;
                    case 'date':
                        if (item?.value) item.value = Dates.format(item.value, DateFormat.DATE_01);
                        break;
                    case 'time':
                        if (item?.value) item.value = Dates.format(item.value, DateFormat.HOUR_01);
                        break;
                    case 'datetime':
                        if (item?.value) item.value = Dates.format(item.value, DateFormat.DATETIME_01);
                        break;
                }
            });
        });
        return data;
    }

    private getActivityColumns(): void {
        const colums: string[] = [];

        this.columns.forEach((element) => {
            if (element.hide?.visible) {
                colums.push(element.header.key);
            }
        });

        this.displayedColumns = [...colums];
        this.lastColumHeader = this.displayedColumns[this.displayedColumns.length - 1];

        const activities = new Set<WorkOrdersActivity>();
        const activitiesId = new Set<string>();

        this.workOrderList.forEach((workOrder) => {
            workOrder.activities?.forEach((item) => {
                if (item?.activity.id) {
                    activities.add(item);
                    activitiesId.add(item.activity.id.toString());
                }
            });
        });

        this.activityColumns = uniqBy([...activities], 'activity.id');
        this.activitiesId = activitiesId;
        this.displayedColumns.push(...activitiesId);
        this.displayedColumns.push('options');
    }

    private getParamsWorkOrders(): QueryParams {
        const defaultParams = {
            fields: [
                'id',
                'code',
                'description',
                'finalized',
                'priority',
                'started',
                'generated',
                'canceled',
                'status',
                'unit',
                'city',
            ],
            contains: {
                fields: ['code', 'description', 'unit.name', 'unit.description'],
                text: this.filterGroupControl.controls['search'].value,
            },
            sort: { id: SortDirection.DESC },
            offset: this.paginator.pageIndex + 1,
            limit: this.paginator.pageSize,
        };

        const params = {
            status: 'finalized',
            type_licences: 'all',
            ranges: {
                start: Dates.startOrEnd('start', this.filterGroupControl.get('ranges.start')!.value),
                end: Dates.startOrEnd('end', this.filterGroupControl.get('ranges.end')!.value),
                field: 'finalized_at',
            },
            finalized_by: this.filterGroupControl.controls['finalized_by'].value,
            cities: this.filterGroupControl.controls['cities'].value,
            unit_types: this.filterGroupControl.controls['unit_types'].value,
            routes: this.filterGroupControl.controls['routes'].value,
            tasks: this.filterGroupControl.controls['tasks'].value,
        };

        return setParams(defaultParams, params);
    }

    private getParamsActivities(): QueryParams {
        const defaultParams = {
            fields: [],
            sort: { position: SortDirection.ASC },
            paginate: false,
        };

        const params = {
            type_licences: 'all',
            ranges: {
                start: Dates.startOrEnd('start', this.filterGroupControl.get('ranges.start')!.value),
                end: Dates.startOrEnd('end', this.filterGroupControl.get('ranges.end')!.value),
            },
            tasks: this.filterGroupControl.controls['tasks'].value,
            work_orders: this.filterGroupControl.controls['work_orders'].value,
        };
        return setParams(defaultParams, params);
    }

    private getActivities(workOrders: WorkOrder[], total: number): void {
        this.workOrdersActivitiesService.getActivities(this.getParamsActivities()).subscribe({
            next: (response) => {
                const resultsArray = workOrders.map((workOrder) => {
                    workOrder.activities = response.data.filter((activity: any) => activity.order.id === workOrder.id);
                    return workOrder;
                });

                this.workOrderList = this.formatActivities(resultsArray);

                this.dataSource.data = this.workOrderList;

                this.resultsLength = total;
                this.filterGroupControl.controls['work_orders_length'].setValue(total);
                this.filterGroupControl.controls['activities_length'].setValue(this.selectedTaskActivities);

                // set filters changes
                this.setFilters();

                this.getActivityColumns();

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getWorkOrders(): void {
        // set filters changes
        this.setFilters();

        this.dataSource.data = [];
        this.selectedWorkOrders?.clear();
        this.filterGroupControl.controls['selected_work_orders'].setValue([]);
        this.loading = true;

        this.workOrdersService.getCustomWorkOrders(this.getParamsWorkOrders()).subscribe({
            next: (response) => {
                this.filterGroupControl.controls['work_orders'].setValue(response.data?.map((x: any) => x.id));
                if (response.data.length > 0) {
                    this.getActivities(response.data, response.meta.total);
                } else {
                    this.dataSource.data = [];
                    this.resultsLength = 0;
                    this.filterGroupControl.controls['work_orders_length'].setValue(0);
                    this.loading = false;
                    this.setFilters();
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    public getColumns(value: Columns[]): void {
        this.columns = value;
        let colums: string[] = [];
        this.columns.forEach((element) => {
            if (element.hide?.visible) {
                colums.push(element.header.key);
            }
        });
        const activities = Array.from(this.activitiesId);
        this.lastColumHeader = activities[activities.length - 1];
        colums = [...colums];
        this.lastColumHeader = colums[colums.length - 1];
        this.displayedColumns = [...colums, ...activities];
    }

    public getSearch(): void {
        this.paginator.firstPage();
        this.getWorkOrders();
    }

    public onRangeDatesChange(value: DateRange<Date>): void {
        this.filterGroupControl.controls['ranges'].setValue(value);
        this.getWorkOrders();
    }

    public onUsersSelectionChange(): void {
        this.getWorkOrders();
    }

    public onTasksSelectionChange(tasks: TaskActivityCustom[] | null): void {
        if (tasks) {
            this.selectedTaskActivities = tasks.reduce((acc, current) => acc + current.activities, 0);
        } else {
            this.selectedTaskActivities = 0;
        }

        this.getWorkOrders();
    }

    public advancedFiltersChange(): void {
        this.getWorkOrders();
    }

    public getPriorityColor(value: any): string {
        switch (value) {
            case 'low':
                return 'bg-success-500 dark:bg-success-600';
            case 'medium':
                return 'bg-warning-500 dark:bg-warning-600';
            case 'high':
                return 'bg-error-500 dark:bg-error-600';
            case 'critical':
                return 'bg-error-500 dark:bg-error-600';
            default:
                return 'bg-gray-500 dark:bg-gray-600';
        }
    }

    public openDialogMaps(coordinates: number[]): void {
        this.matDialog.open(InvianGoogleMapDialogComponent, {
            data: {
                latitude: coordinates[0],
                longitude: coordinates[1],
            } as Ubication,
            width: '100%',
            maxWidth: '600px',
        });
    }

    public getDateDifference(end: string, start: string): string | null {
        if (!end || !start) {
            return '';
        }
        const daysDifference = differenceInDays(new Date(end), new Date(start));
        const hoursDifference = differenceInHours(new Date(end), new Date(start)) % 24;
        const secDifference = differenceInSeconds(new Date(end), new Date(start)) % (24 * 60);

        let result = '';
        if (daysDifference > 0) {
            result += `${daysDifference}d `;
        }
        if (hoursDifference > 0) {
            result += ` ${hoursDifference}h`;
        }
        if (daysDifference === 0 && hoursDifference === 0) {
            result += `${secDifference}s `;
        }

        return result.trim();
    }

    public onCopy(data: WorkOrder): void {
        this.translateService
            .get(['work_order.label', 'unit.label', 'unit_type.label', 'city.label', 'activities.label'])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const activities = data.activities
                    ?.filter((item) => item?.value)
                    .map((item) => `• ${resp['activities.label']}: ${item.activity.name}\n  Value: ${item.value}`)
                    .join('\n');

                const message = [
                    `${resp['work_order.label']}: ${data.code}\n`,
                    `${resp['unit.label']}: ${data.unit?.name}\n`,
                    `${resp['unit_type.label']}: ${data.unit?.type?.name}\n`,
                    `${resp['city.label']}: ${data.city?.name}\n`,
                    `${activities ? resp['activities.label'] + ':\n' + activities : ''}`,
                ].join('');

                this.clipboard.copy(message);
            });
    }

    public toggleSelectable(): void {
        const columns = cloneDeep(this.columns);

        if (!this.selectedWorkOrders) {
            columns.unshift({
                header: { key: 'select', label: '' },
                cell: 'select',
                type: 'template',
                sortable: false,
                hide: { label: 'select.label', visible: true },
            });
            this.selectedWorkOrders = new Set<number>();
        } else {
            columns.shift();
            this.selectedWorkOrders = null;
        }

        this.filterGroupControl.controls['selected_work_orders'].setValue([]);

        // set filters changes
        this.setFilters();

        this.columns = columns;

        this.getActivityColumns();
    }

    public onChangeSelected(data: WorkOrder): void {
        if (!this.selectedWorkOrders) return;

        if (this.selectedWorkOrders.has(data.id)) {
            this.selectedWorkOrders.delete(data.id);
        } else {
            this.selectedWorkOrders.add(data.id);
        }

        this.filterGroupControl.controls['selected_work_orders'].setValue(Array.from(this.selectedWorkOrders));

        // set filters changes
        this.setFilters();
    }

    public getUser(data: WorkOrder): User {
        return {
            id: data.finalized!.id,
            name: data.finalized!.name,
            lastname: data.finalized!.lastname,
            avatar_url:
                data.finalized!.avatar_url === 'invian-sources/images/profile.png'
                    ? undefined
                    : data.finalized!.avatar_url,
        };
    }
}
