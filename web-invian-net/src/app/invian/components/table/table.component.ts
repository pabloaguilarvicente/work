/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    Component,
    computed,
    EventEmitter,
    Input,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Cell, Columns, filterPredicate, Sort, sortingDataAccessor } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { GeneralService } from '@shared/services/general.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, filter as filterLodash, get, isEqual, isUndefined, map, merge } from 'lodash-es';
import { filter, Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-table',
    templateUrl: './table.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatIconModule,
        MatSortModule,
        MatTableModule,
        MatTooltipModule,
        MatButtonModule,
        MatPaginatorModule,
        MatCheckboxModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianUserComponent,
    ],
})
export class InvianTableComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;

    public filteredDataSource = new MatTableDataSource();
    public pageSize: number = this.pageSizeService.getPageSizeValue();
    public resultsLength = 0;
    public itemsBeingDeleted = new Set<number>();
    public skeletonRowsArray = computed(() => Array<number>(this.skeletonRows()).fill(1));
    public fileTypes = FileTypes;
    private defaultSort!: Sort;
    private alreadyRecovered = false;
    private onDestroy = new Subject<void>();

    @Input() columns: Columns[] = [];
    @Input() customColumns?: TemplateRef<any>;
    @Input() sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    @Input() dataSource?: any[];
    readonly showPaginator = input<boolean>(true);
    @Input() serviceParams?: ServiceParams;
    readonly selectable = input<boolean>(true);
    @Input() loading = false;
    readonly update = input<Subject<void>>();
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('table');
    readonly skeletonRows = input<number>(10);
    @Input() search?: string | null;

    @Output() readonly totalChange = new EventEmitter<number>();
    @Output() readonly sortChange = new EventEmitter<Sort>();
    @Output() readonly deleteChange = new EventEmitter<number>();
    @Output() readonly deleteItemChange = new EventEmitter<any>();
    @Output() readonly selecteChange = new EventEmitter<any>();
    @Output() readonly paginatedDataSourceChange = new EventEmitter<any[]>();
    @Output() readonly selecteColumnChange = new EventEmitter<boolean>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private invianConfirmation: InvianConfirmationService,
        private generalService: GeneralService,
        private invianFiltersService: InvianFiltersService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        // check if columns exist, filter hidden columns
        if ('columns' in changes && this.columns) {
            this.columns = cloneDeep(filterLodash(this.columns, ['hide.visible', true]) as Columns[]);
        }

        // check if dataSource is exists
        if ('dataSource' in changes && this.dataSource) {
            setTimeout(() => {
                this.setDataSource();
                this.itemsBeingDeleted.clear();
            });
        }

        // check if sort is exists and sort is not the first change
        if ('sort' in changes && !changes['sort']?.firstChange) {
            // check if sort is not equal to previous value
            if (!isEqual(this.sort, { active: this.matSort.active, direction: this.matSort.direction })) {
                this.matSort.active = this.sort.active;
                this.matSort.direction = this.sort.direction;

                // check if serviceParams is exists and paginate is not false
                if (this.serviceParams && !(get(this.serviceParams, 'params.paginate') === false)) {
                    this.getService(true);
                } else {
                    this.matPaginator.firstPage();
                }
            }
        }

        // check if serviceParams is exists
        if ('serviceParams' in changes && this.serviceParams) {
            this.matPaginator.pageIndex = 0;

            // check if paginate is not false or check if showPaginator is true and matPaginator is defined
            if (!(get(this.serviceParams, 'params.paginate') === false)) {
                this.filteredDataSource.paginator = null;
            } else if (this.showPaginator() && this.matPaginator) {
                this.filteredDataSource.paginator = this.matPaginator;
            }

            setTimeout(() => {
                this.getService();
            });
        }

        // check if search is exists and search is not the first change
        if ('search' in changes && !changes['search'].firstChange) {
            // check if serviceParams is exists and paginate is not false
            if (this.serviceParams && !(get(this.serviceParams, 'params.paginate') === false)) {
                this.getService(true);
            } else {
                this.filteredDataSource.filter = this.search?.trim().toLowerCase() || '';
                this.matPaginator.firstPage();
            }
        }
    }

    ngOnInit(): void {
        this.defaultSort = cloneDeep(this.sort);
        this.getPageSize();
    }

    ngAfterViewInit(): void {
        // listen for sort change
        this.matSortChange();

        // listen for paginator change
        this.matPaginatorChange();

        // listen for update change
        this.updateChange();

        // add accessors to filteredDataSource
        this.addAccessorsFilteredDataSource();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * listen for sort change
     */
    private matSortChange(): void {
        this.matSort.sortChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            const sort: Sort = {
                active: this.matSort.direction ? this.matSort.active : this.defaultSort.active,
                direction: (this.matSort.direction as SortDirection) || this.defaultSort.direction,
            };

            this.sortChange.emit(sort);
            this.sort = sort;

            // check if serviceParams is exists and paginate is not false
            if (this.serviceParams && !(get(this.serviceParams, 'params.paginate') === false)) {
                this.getService(true);
            } else {
                // check if dataSource is defined or paginate is false
                this.matPaginator.firstPage();

                // check if restoreParams is true
                if (this.restoreParams()) {
                    this.getParams();
                }
            }
        });
    }

    /**
     * listen for paginator change
     */
    private matPaginatorChange(): void {
        if (this.matPaginator) {
            let lastPageSize = this.matPaginator.pageSize;

            this.matPaginator.page.pipe(takeUntil(this.onDestroy)).subscribe((event: PageEvent) => {
                if (event.pageSize !== lastPageSize) {
                    this.matPaginator.firstPage();
                    lastPageSize = event.pageSize;
                }

                // check if serviceParams is exists and paginate is not false
                if (this.serviceParams && !(get(this.serviceParams, 'params.paginate') === false)) {
                    this.getService();
                } else if (this.restoreParams()) {
                    // check if dataSource is defined or paginate is false and restoreParams is true
                    this.getParams();
                }
            });
        }
    }

    /**
     * listen for update change
     */
    private updateChange(): void {
        // check if dataSource is not defined
        if (isUndefined(this.dataSource)) {
            // Listen if an update is required
            this.update()
                ?.pipe(takeUntil(this.onDestroy))
                .subscribe(() => {
                    this.getService();
                });
        }
    }

    /**
     * add accessors to filteredDataSource
     */
    private addAccessorsFilteredDataSource(): void {
        // check if dataSource is defined or if paginate is false
        if (!isUndefined(this.dataSource) || get(this.serviceParams, 'params.paginate') === false) {
            this.filteredDataSource.sort = this.matSort;

            // check if showPaginator is true and matPaginator is defined
            if (this.showPaginator() && this.matPaginator) {
                this.filteredDataSource.paginator = this.matPaginator;
            }

            // sort the data
            this.filteredDataSource.sortingDataAccessor = (data: any, sortHeaderId: string) => {
                return sortingDataAccessor(data, sortHeaderId);
            };

            // filter the data
            this.filteredDataSource.filterPredicate = (data: any, filter: string) => {
                return filterPredicate(data, filter);
            };
        }

        // output data from current page
        this.filteredDataSource.connect().subscribe((data) => {
            this.paginatedDataSourceChange.emit(data);
        });
    }

    /**
     * get pagination size
     */
    private getPageSize(): void {
        this.pageSizeService
            .getPageSize()
            .pipe(
                takeUntil(this.onDestroy),
                filter((pageSize) => pageSize !== this.pageSize)
            )
            .subscribe((pageSize) => {
                // TODO: pending evaluation
                // this.pageSize = pageSize;
            });
    }

    /**
     * get service
     */
    private getService(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.getService$().subscribe({
            next: (response) => {
                this.setServiceData(response);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * get service observable
     */
    private getService$(): Observable<PaginatedResponse> {
        this.loading = true;
        return this.generalService.getService(this.serviceParams!.route, this.getParams());
    }

    /**
     * get params
     */
    private getParams(): QueryParams {
        this.getFilters();

        const defaultParams: QueryParams = {
            contains: {
                text: this.search || '',
            },
            sort: { [this.sort.active || 'id']: this.sort.direction || SortDirection.DESC },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(defaultParams, this.serviceParams?.params);

        this.setFilters(params);

        return params;
    }

    /**
     * Recover filters from filter service
     */
    private getFilters(): void {
        // check if restoreParams is exists and alreadyRecovered is false
        if (this.restoreParams() && !this.alreadyRecovered) {
            const savedFilter = this.invianFiltersService.get(this.restoreKey());

            if (savedFilter?.['contains']) {
                this.search = savedFilter['contains']['text'];
                delete savedFilter['contains'];
            }

            if (savedFilter?.['sort']) {
                this.sort.active = Object.keys(savedFilter['sort'])[0] || 'id';
                this.sort.direction = savedFilter['sort'][this.sort.active] || SortDirection.DESC;
                delete savedFilter['sort'];
            }

            if (savedFilter?.['offset']) {
                if (this.showPaginator() && this.matPaginator) {
                    this.matPaginator.pageIndex = savedFilter['offset'] - 1;
                }

                delete savedFilter['offset'];
            }

            if (savedFilter?.['limit']) {
                delete savedFilter['limit'];
            }

            merge(this.serviceParams?.params, savedFilter);

            this.alreadyRecovered = true;
        }
    }

    /**
     * Save filters to filter service
     */
    private setFilters(queryParams: QueryParams): void {
        const params = cloneDeep(queryParams);
        if (this.restoreParams()) {
            // check if dataSource is defined or if paginate is false
            if (!isUndefined(this.dataSource) || get(this.serviceParams, 'params.paginate') === false) {
                params.offset = this.matPaginator.pageIndex + 1;
                params.limit = this.matPaginator.pageSize;
            }

            this.invianFiltersService.set(this.restoreKey(), params);
        }
    }

    /**
     * set service data
     */
    private setServiceData(response: PaginatedResponse): void {
        this.filteredDataSource.data = response.data;

        // check if paginate is false
        if (get(this.serviceParams, 'params.paginate') === false) {
            this.resultsLength = response.data.length;
        } else {
            this.resultsLength = response.meta.total;
        }

        this.totalChange.emit(this.resultsLength);
        this.loading = false;
    }

    /**
     * set data
     */
    private setDataSource(): void {
        const data = this.dataSource;

        if (this.dataSource && this.showPaginator()) {
            this.filteredDataSource.paginator = this.matPaginator;
        }

        this.filteredDataSource.data = data!;
        this.resultsLength = data!.length;
        this.totalChange.emit(this.resultsLength);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * set pagination size
     */
    public setPageSize(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);

        if (this.dataSource) {
            this.setDataSource();
        }
    }

    /**
     * get header
     */
    public getHeader(value: Columns[]): string[] {
        return map(value, 'header.key');
    }

    public getCell(value: any, labels: Cell[] | string): string {
        const response: string[] = [];

        switch (typeof labels) {
            case 'string':
                return get(value, labels);
            case 'object':
                labels.forEach((label) => {
                    response.push(
                        [
                            label.before ? label.before : '',
                            get(value, label.value),
                            label.after ? label.after : '',
                        ].join('')
                    );
                });

                return response.join(' ');
        }
    }

    /**
     * get priority color
     */
    public getPriorityColor(value: any, labels: string): string {
        const priority = get(value, labels);
        switch (priority) {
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

    /**
     * Emits selected row event
     */
    public onSelectRow(data: any): void {
        this.selecteChange.emit(data);
    }

    /**
     * open delete dialog
     */
    public deleteDialog(data: any, labels: any, open: boolean): void {
        if (!open) {
            this.itemsBeingDeleted.add(data.id);
            this.deleteChange.emit(get(data, labels));
            this.deleteItemChange.emit(data);
            return;
        }

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.itemsBeingDeleted.add(data.id);
                    this.deleteChange.emit(get(data, labels));
                    this.deleteItemChange.emit(data);
                }
            });
    }

    /**
     * Emits column selection event
     */
    public onSelectColumn(event: MatCheckboxChange): void {
        this.selecteColumnChange.emit(event.checked);
    }
}
