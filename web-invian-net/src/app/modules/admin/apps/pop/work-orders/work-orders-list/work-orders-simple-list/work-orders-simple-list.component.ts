/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PopWOCampaignsService } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns.service';
import { PopWOInstruction } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.model';
import { WorkOrdersInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.service';
import { PopWOStatusCount, PopWorkOrder } from '@modules/admin/apps/pop/work-orders/work-orders.model';
import { PopWorkOrdersService } from '@modules/admin/apps/pop/work-orders/work-orders.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { Person } from '@shared/models/person.model';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { assign, cloneDeep, merge, orderBy, set } from 'lodash-es';
import { Subject, filter, finalize, takeUntil } from 'rxjs';

interface Filters {
    ranges?: DateRange<string>;
    status?: string;
    cities?: number;
    campaigns?: number;
    face_element_types?: string;
    unit_types?: number;
    creators?: number[];
}

interface GroupedArt {
    art: any;
    instructions: {
        id: number;
        instruction: any;
        status: string;
        value: any;
        start_date: string;
        is_required: boolean;
        finalized: any;
    }[];
    finalized: any;
    value: string | null;
}

@Component({
    selector: 'app-work-orders-simple-list',
    templateUrl: 'work-orders-simple-list.component.html',
    animations: [
        trigger('detailExpand', [
            state('collapsed,void', style({ height: '0px', minHeight: '0' })),
            state('expanded', style({ height: '*' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ],
    imports: [
        NgClass,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatBadgeModule,
        MatCheckboxModule,
        MatTableModule,
        MatPaginator,
        MatSortModule,
        TranslateModule,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianUserComponent,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianTimeAgoPipe,
        InvianNumbersPipe,
    ],
})
export class WorkOrdersSimpleListComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;

    private onDestroy = new Subject<void>();

    public dataSource = new MatTableDataSource<PopWorkOrder>([]);
    public workOrderInstructionsMap = new Map<number, PopWOInstruction[]>();
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public workOrdersLoading = new Map<number, boolean>();
    public instructionsLoading = new Map<number, boolean>();
    public persons = new Map<number, Person>();
    public statusCounterData: PopWOStatusCount[] = [];
    public filtersSelected: Filters = {};
    public popWOcampaigns = new Map<number, any>();
    public rowExpanded = new Map<PopWorkOrder, boolean>();
    public expandedAll = false;
    public loading = false;
    public resultsLength = 0;
    public pageSize!: number;
    public skeleton = new Array(5).fill(0);
    public selectedWorkOrders: Map<number, PopWorkOrder> | null = null;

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
            type: 'template',
            sortable: true,
            hide: { label: 'created_finalized_by', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type_unit.name', label: 'unit_type.label' },
            cell: 'unit.type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'unit.face.type_element', label: 'element_type.label' },
            cell: 'unit.face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: false },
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
            header: { key: 'campaign', label: 'campaign.label' },
            cell: 'campaign',
            type: 'template',
            sortable: false,
            hide: { label: 'campaign.label', visible: true },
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

    public serviceParams: ServiceParams = {
        route: 'pop/v2/workorders',
        params: {
            fields: [],
            contains: { fields: ['unit.name'] },
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'created_by',
            label: 'created_by.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: (row) => `${row.person.name} ${row.person.lastname}`,
                captions: 'person.email',
                avatar: 'person.avatar_url',
            },
            serviceParams: {
                route: 'persons/users',
                params: {
                    fields: ['id', 'person'],
                    contains: { fields: ['person.fullname', 'person.email'] },
                    sort: { 'person.name': SortDirection.ASC },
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
                    key: 'cancelled',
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
            filter: 'face_element_types',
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
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/faces/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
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
    ];

    public campaignSelectorConfig: SelectorConfig = {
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
            },
        },
    };

    @Input() search: string | null = null;
    @Input() activeTab = 0;
    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService,
        private invianFiltersService: InvianFiltersService,
        private usersService: UsersService,
        private popWorkOrdersService: PopWorkOrdersService,
        private popWOCampaignsService: PopWOCampaignsService,
        public pageSizeService: PageSizeService,
        private workOrdersInstructionsService: WorkOrdersInstructionsService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
        this.getPageSize();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && !changes['search'].firstChange) {
            this.getSearch();
        }

        if ('activeTab' in changes && !changes['activeTab'].firstChange) {
            const { currentValue, previousValue } = changes['activeTab'];

            if (currentValue === 0 && previousValue !== 0) {
                this.expandedAll = false;
                this.rowExpanded.forEach((_, key) => this.rowExpanded.set(key, this.expandedAll));
            }
        }
    }

    ngAfterViewInit(): void {
        this.initEvents();
        this.getCounterData();

        setTimeout(() => {
            this.getDataSource();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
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

        this.filtersSelected = savedFilters.WoSimpleFiltersSelected ?? this.filtersSelected;

        if (this.filtersSelected) {
            merge(this.serviceParams.params, this.filtersSelected);
        }

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }
    }

    private getPageSize(): void {
        this.pageSizeService
            .getPageSize()
            .pipe(
                takeUntil(this.onDestroy),
                filter((pageSize) => pageSize !== this.pageSize)
            )
            .subscribe((pageSize) => {
                this.pageSize = pageSize;
            });
    }

    private initEvents(): void {
        this.matSort.sortChange.subscribe(() => {
            this.sort = {
                active: this.matSort.direction ? this.matSort.active : 'created_at',
                direction: (this.matSort.direction as SortDirection) || SortDirection.DESC,
            };
            this.getDataSource(true);
        });

        this.matPaginator.page.subscribe(() => this.getDataSource());
    }

    private getSearch(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', this.search));
        this.getDataSource(true);
    }

    private getCounterData(): void {
        this.popWorkOrdersService.statusCount(this.filtersSelected).subscribe({
            next: (response) => {
                const order = ['pending', 'finalized', 'cancelled'];
                this.statusCounterData = orderBy(response.data, (item) => order.indexOf(item.status));
            },
        });
    }

    private getDataSource(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.popWorkOrdersService.getAll(this.getParams()).subscribe({
            next: (response) => {
                this.instructionsLoading.clear();
                this.workOrderInstructionsMap.clear();

                response.data.forEach((item) => {
                    this.rowExpanded.set(item, this.expandedAll);
                });

                this.dataSource.data = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;

                this.loadData.emit(this.resultsLength);
                this.getWorkOrderCampaigns(response.data);
                this.getWorkOrderInstructions(response.data);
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
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = this.filtersSelected;

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return setParams(defaultParams, params);
    }

    private getWorkOrderInstructions(workOrders: PopWorkOrder[]): void {
        if (workOrders.length === 0) return;

        const workOrderIds = workOrders.map((wo) => wo.id);

        workOrderIds.forEach((id) => this.instructionsLoading.set(id, true));

        const params = {
            fields: [
                'id',
                'status',
                'value',
                'start_date',
                'is_required',
                'instruction.id',
                'instruction.name',
                'instruction.type',
                'description',
                'art',
                'order.id',
                'order.status',
                'order.licences_id',
                'created_at',
                'created_by',
                'finalized',
            ],
            sort: { 'instruction.name': SortDirection.ASC },
            paginate: false,
            work_orders: workOrderIds,
        };

        this.workOrdersInstructionsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((instruction) => {
                    const woId = instruction.order?.id;

                    if (!woId) return;

                    if (!this.workOrderInstructionsMap.has(woId)) {
                        this.workOrderInstructionsMap.set(woId, []);
                    }

                    this.workOrderInstructionsMap.get(woId)!.push(instruction);
                });

                this.getAllPersons(response.data);

                workOrderIds.forEach((id) => this.instructionsLoading.set(id, false));
            },
            error: () => {
                workOrderIds.forEach((id) => this.instructionsLoading.set(id, false));
            },
        });
    }

    private getAllPersons(instructions: PopWOInstruction[]): void {
        const personIds = new Set<number>();

        this.dataSource.data.forEach((workOrder) => {
            if (workOrder.generated?.by && !this.persons.has(workOrder.generated.by)) {
                personIds.add(workOrder.generated.by);
            }

            if (workOrder.finalized?.by && !this.persons.has(workOrder.finalized.by)) {
                personIds.add(workOrder.finalized.by);
            }
        });

        instructions.forEach((item) => {
            if (item.finalized?.by && !this.persons.has(item.finalized.by)) {
                personIds.add(item.finalized.by);
            }
        });

        if (personIds.size === 0) return;

        const params = {
            fields: [],
            users: Array.from(personIds),
        };
        this.usersService.getUsers(params).subscribe({
            next: (results) => {
                results.data.forEach((item) => {
                    if (item.user?.id) {
                        this.persons.set(item.user.id, item as Person);
                    }
                });
            },
        });
    }

    private getWorkOrderInstructionsForRow(rowId: number): PopWOInstruction[] {
        return this.workOrderInstructionsMap.get(rowId) || [];
    }

    private getWorkOrderCampaigns(data: PopWorkOrder[]): void {
        if (data.length === 0) return;

        this.popWOcampaigns.clear();

        data.forEach((item) => {
            this.popWOcampaigns.set(item.id, null);
        });

        if (this.columns.find((column) => column.header.key === 'campaign')?.hide?.visible) {
            this.getCampaignsByIds();
        }
    }

    private getCampaignsByIds(): void {
        const ids = new Set<number>();

        this.popWOcampaigns.forEach((item, key) => {
            ids.add(key);
        });

        if (ids.size === 0) return;

        const params = {
            fields: [],
            work_orders: Array.from(ids),
            paginate: false,
        };
        this.popWOCampaignsService.getAll(params).subscribe({
            next: (results) => {
                results.data.forEach((item) => {
                    if (item.work_order?.id) {
                        this.popWOcampaigns.set(item.work_order.id, item);
                    }
                });
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get displayedColumns(): string[] {
        return this.columns.filter((col) => col.hide?.visible).map((col) => col.header.key);
    }

    public getGroupedArtsForRow(rowId: number): GroupedArt[] {
        const items = this.getWorkOrderInstructionsForRow(rowId);
        const grouped = new Map<number, GroupedArt>();

        items.forEach((item) => {
            if (item.art) {
                const artId = item.art.id;

                if (!grouped.has(artId)) {
                    grouped.set(artId, {
                        art: item.art,
                        instructions: [],
                        finalized: item.finalized,
                        value: item.value,
                    });
                }

                grouped.get(artId)!.instructions.push({
                    id: item.id,
                    instruction: item.instruction,
                    status: item.status,
                    value: item.value,
                    start_date: item.start_date,
                    is_required: item.is_required,
                    finalized: item.finalized,
                });
            }
        });

        return Array.from(grouped.values()).sort((a, b) => a.art.name.localeCompare(b.art.name));
    }

    /**
     * Set sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Set columns value
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        if (this.columns.find((column) => column.header.key === 'campaign')?.hide?.visible) {
            this.getCampaignsByIds();
        }
    }

    public onSelectRow(id: number): void {
        this.router.navigate(['apps/pop/work-orders/details', id]);
    }

    public getWorkOrderPersons(value: PopWorkOrder): Person[] {
        const persons: Person[] = [];

        if (value.generated?.by && this.persons.has(value.generated.by)) {
            persons.push(this.persons.get(value.generated.by)!);
        }

        if (value.finalized?.by && this.persons.has(value.finalized.by)) {
            persons.push(this.persons.get(value.finalized.by)!);
        }

        return persons;
    }

    public getInstructionPerson(userId: number): Person | null {
        return this.persons.get(userId) ?? null;
    }

    public onRangeDatesChange(value: DateRange<Date> | null) {
        if (!value) {
            set(this.filtersSelected, 'ranges', null);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01) + DateFormat.START_HOUR,
                end: Dates.format(value.end, DateFormat.DATE_01) + DateFormat.END_HOUR,
            };

            set(this.filtersSelected, 'ranges', ranges);
        }

        // Save filters
        this.invianFiltersService.set('WoSimpleFiltersSelected', this.filtersSelected);

        // Get work orders
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.ranges', this.filtersSelected.ranges));
        this.getDataSource(true);

        // Get counter data
        this.getCounterData();
    }

    public getSelection(value: Filters): void {
        assign(this.filtersSelected, value);
        assign(this.serviceParams.params, this.filtersSelected);

        // Save filters
        this.invianFiltersService.set('WoSimpleFiltersSelected', this.filtersSelected);

        // Get work orders
        this.getDataSource(true);

        // Get counter data
        this.getCounterData();
    }

    public onCopy(data: PopWorkOrder): void {
        this.translateService
            .get([
                'status.label',
                'unit.label',
                'face_type.label',
                'unit_type.label',
                'element_type.label',
                'start_date.label',
                'end_date.label',
                data.status + '.label',
            ])
            .pipe(finalize(() => this.invianMessages.success('copy_to_clipboard.label')))
            .subscribe((resp: Record<string, string>) => {
                this.clipboard.copy(
                    `${resp['status.label']}: ${resp[data.status + '.label']}\n` +
                        `${resp['unit.label']}: ${data.unit.name}\n` +
                        `${resp['face_type.label']}: ${data.unit.face.type.name}\n` +
                        `${resp['unit_type.label']}: ${data.unit.type_unit.name}\n` +
                        `${resp['element_type.label']}: ${data.unit.face.type_element}\n` +
                        `${resp['start_date.label']}: ${data.start_date ?? ''}\n` +
                        `${resp['end_date.label']}: ${data.finalized?.at ?? data.cancelled?.at ?? ''}`
                );
            });
    }

    public deleteItem(row: PopWorkOrder): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.workOrdersLoading.set(row.id, true);
                    this.popWorkOrdersService.delete(row.id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.workOrdersLoading.delete(row.id);
                            this.getDataSource();
                        },
                        error: () => {
                            this.workOrdersLoading.delete(row.id);
                        },
                    });
                }
            });
    }

    public getBackgroundColorStatus(status: string): string {
        switch (status) {
            case 'pending':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'cancelled':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'finalized':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            default:
                return '';
        }
    }

    public getStatusClass(status: string): string {
        switch (status) {
            case 'pending':
                return 'bg-error-500 shadow-lg shadow-error-500/50';
            case 'cancelled':
                return 'bg-gray-300 shadow-lg shadow-gray-500/50 dark:bg-gray-700';
            case 'finalized':
                return 'bg-success-500 shadow-lg shadow-success-500/50';
            default:
                return 'bg-gray-300 shadow-lg shadow-gray-500/50 dark:bg-gray-700';
        }
    }

    public campaignSelectionChange($event: Campaign | null) {
        set(this.filtersSelected, 'campaigns', $event?.id);

        // Save filters
        this.invianFiltersService.set('WoSimpleFiltersSelected', this.filtersSelected);

        // Get work orders
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.campaigns', this.filtersSelected.campaigns));
        this.getDataSource(true);

        // Get counter data
        this.getCounterData();
    }

    public expandRow(row: PopWorkOrder): void {
        const expanded = this.rowExpanded.get(row) ?? false;
        this.rowExpanded.set(row, !expanded);
    }

    public toggleExpandAll(): void {
        this.expandedAll = !this.expandedAll;
        this.rowExpanded.forEach((_, key) => this.rowExpanded.set(key, this.expandedAll));
    }

    public toggleSelectionOption(): void {
        const currentColumns = this.columns;

        if (!this.selectedWorkOrders) {
            currentColumns.unshift({
                header: { key: 'select', label: '' },
                cell: 'select',
                type: 'template',
                sortable: false,
                hide: { label: 'name.label', visible: true },
            });
            this.selectedWorkOrders = new Map<number, PopWorkOrder>();
        } else {
            currentColumns.shift();
            this.selectedWorkOrders = null;
        }

        this.columns = cloneDeep(currentColumns);
    }

    public onSelectWorkOrder(data: PopWorkOrder): void {
        if (!this.selectedWorkOrders) {
            this.selectedWorkOrders = new Map<number, PopWorkOrder>();
        }

        if (this.selectedWorkOrders.has(data.id)) {
            this.selectedWorkOrders.delete(data.id);
        } else {
            this.selectedWorkOrders.set(data.id, data);
        }
    }

    public openDialogToAssignWorkOrders(): void {
        if (this.selectedWorkOrders && this.selectedWorkOrders.size > 0) {
            this.invianConfirmation
                .delete({
                    title: 'delete_confirmation_plural.label',
                    template: [
                        {
                            label: 'span',
                            text: 'delete_confirmation_plural.message',
                        },
                        {
                            label: 'strong',
                            text: 'delete_confirmation_plural.warning',
                        },
                    ],
                })
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        const workOrderIds = Array.from(this.selectedWorkOrders!.keys());

                        const body = {
                            ids: workOrderIds,
                        };
                        this.popWorkOrdersService.deleteBulk(body).subscribe({
                            next: () => {
                                this.toggleSelectionOption();
                                this.getDataSource();
                            },
                            error: () => {
                                this.toggleSelectionOption();
                                this.getDataSource();
                            },
                        });
                    }
                });
        }
    }
}
