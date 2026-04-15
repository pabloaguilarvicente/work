import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { DownloadsHistoryDialogComponent } from '@modules/admin/apps/pop/status/status-list/downloads-history/downloads-history.component';
import { LastIncidencesDialogComponent } from '@modules/admin/apps/pop/status/status-list/last-incidences/last-incidences.component';
import { SchedulesDialogComponent } from '@modules/admin/apps/pop/status/status-list/schedules/schedules.component';
import { StatusService } from '@modules/admin/apps/pop/status/status.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { merge, orderBy } from 'lodash-es';

interface Filters {
    status?: string;
    manual?: boolean;
    element_types?: string;
    unit_types?: number;
    cities?: number;
    face_types?: number;
}

@Component({
    selector: 'app-status-list',
    templateUrl: 'status-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatMenuModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianHideOptionComponent,
        InvianMediaFilesComponent,
        InvianOrderOptionComponent,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
    ],
})
export class StatusListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = null;
    private filtersSelected: Filters = {};

    public dataSource: PopLicence[] = [];
    public loading = true;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public rowsBeingDeleted: Set<number> = new Set<number>();
    public viewMode: 'grid' | 'list' = 'list';
    public counterData: [string, number][] = [];

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.face.type.name', label: 'face_type.label' },
            cell: 'unit.face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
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
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'capture_type_details', label: 'capture_type.label' },
            cell: 'capture_type_details',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_type.label', visible: true },
        },
        {
            header: { key: 'latest_file', label: 'captures.last' },
            cell: 'latest_file',
            type: 'template',
            sortable: true,
            hide: { label: 'image.label', visible: true },
        },
        {
            header: { key: 'latest_file.captured_at', label: 'capture_date.last' },
            cell: 'latest_file.captured_at',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.last', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public statusFieldConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'ok',
                name: 'ok.label',
            },
            {
                key: 'error',
                name: 'error.label',
            },
            {
                key: 'unknown',
                name: 'no_registers.label',
            },
            {
                key: 'manual',
                name: 'manual.label',
            },
        ],
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'face_element_types',
            label: 'element_type.label',
            cleanable: true,
            multiple: false,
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
            multiple: false,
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
                    paginate: false,
                },
            },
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
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: false,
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
                    paginate: false,
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        public pageSizeService: PageSizeService,
        private statusService: StatusService,
        private matDialog: MatDialog,
        private invianFiltersService: InvianFiltersService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getPopStatus();
        this.getCounterData();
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
        this.viewMode = savedFilters.viewMode ?? this.viewMode;
    }

    /**
     * Get counter by status
     */
    private getCounterData(): void {
        const params = {
            services: ServiceId.POP_V2,
            ...this.filtersSelected,
        };

        this.statusService.statusCount(params).subscribe({
            next: (response) => {
                const order = ['ok', 'error', 'no_registers', 'manual'];
                this.counterData = orderBy(
                    Object.entries(response.data).filter((item) => item[1] > 0),
                    (item) => order.indexOf(item[0])
                );
            },
        });
    }

    private getPopStatus(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.statusService.getPopStatus(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.loading = false;
                this.resultsLength = response.meta.total;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['unit.name', 'unit.face.type.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('filtersSelected', this.filtersSelected);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return params;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(search: string | null): void {
        this.search = search;
        this.getPopStatus(true);
    }

    public onSelectionChange(value: string | null): void {
        switch (value) {
            case 'manual':
                this.filtersSelected.status = undefined;
                this.filtersSelected.manual = true;
                break;
            default:
                this.filtersSelected.status = value ? value : undefined;
                this.filtersSelected.manual = value ? false : undefined;
                break;
        }

        this.getPopStatus(true);
        this.getCounterData();
    }

    public getFilters(values: Filters): void {
        merge(this.filtersSelected, values);
        this.getPopStatus(true);
        this.getCounterData();
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getPopStatus(true);
        this.getCounterData();
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getPopStatus();
    }

    public openDialog(row: PopLicence, type: 'last_incidences' | 'downloads' | 'schedule'): void {
        switch (type) {
            case 'last_incidences':
                this.matDialog.open(LastIncidencesDialogComponent, {
                    data: {
                        unit_id: row.unit.id,
                        unit_name: row.unit.name,
                        face_id: row.unit.face.id,
                        face_type_name: row.unit.face.type.name,
                    },
                    width: '95%',
                    maxWidth: '700px',
                    maxHeight: '90vh',
                    autoFocus: false,
                });
                break;
            case 'downloads':
                this.matDialog.open(DownloadsHistoryDialogComponent, {
                    data: row,
                    width: '95%',
                    maxWidth: '600px',
                    autoFocus: false,
                });
                break;
            case 'schedule':
                this.matDialog.open(SchedulesDialogComponent, {
                    data: row,
                    width: '95%',
                    maxWidth: '600px',
                    autoFocus: false,
                });
                break;
        }
    }

    public getBackgroundColorStatus(status: string): string {
        switch (status) {
            case 'ok':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'error':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'no_registers':
                return 'bg-warning-50 text-warning-800 dark:bg-white dark:bg-opacity-5 dark:text-warning-500';
            case 'manual':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-500';
            default:
                return '';
        }
    }

    public getStatus(data: PopLicence): string {
        if (data.manual) {
            return 'manual';
        } else {
            if (data.status === null) {
                return 'no_registers';
            }
            return data.status ? 'ok' : 'error';
        }
    }

    public getColorByStatus(status: string, type: 'soft' | 'fill' | 'text' | 'circle'): string {
        switch (status) {
            case 'ok':
                switch (type) {
                    case 'soft':
                        return 'bg-success-50 dark:bg-white dark:bg-opacity-5 border-success-500';
                    case 'fill':
                        return 'bg-success-500';
                    case 'text':
                        return 'text-success-500';
                    case 'circle':
                        return 'bg-success-500 shadow-success-500/50';
                    default:
                        return '';
                }
            case 'error':
                switch (type) {
                    case 'soft':
                        return 'bg-error-50 dark:bg-white dark:bg-opacity-5 border-error-500';
                    case 'fill':
                        return 'bg-error-500';
                    case 'text':
                        return 'text-error-500';
                    case 'circle':
                        return 'bg-error-500 shadow-error-500/50';
                    default:
                        return '';
                }
            case 'no_registers':
                switch (type) {
                    case 'soft':
                        return 'bg-warning-50 dark:bg-white dark:bg-opacity-5 border-warning-500';
                    case 'fill':
                        return 'bg-warning-500';
                    case 'text':
                        return 'text-warning-500';
                    case 'circle':
                        return 'bg-warning-500 shadow-warning-500/50';
                    default:
                        return '';
                }
            case 'manual':
                switch (type) {
                    case 'soft':
                        return 'bg-gray-50 dark:bg-white dark:bg-opacity-5 border-gray-500';
                    case 'fill':
                        return 'bg-gray-500';
                    case 'text':
                        return 'text-gray-500';
                    case 'circle':
                        return 'bg-gray-300 shadow-gray-500/50 dark:bg-gray-700';
                    default:
                        return '';
                }
            default:
                return '';
        }
    }

    public goToDetails(status: PopLicence): void {
        if (!status.latest_file.captured_at) {
            this.matDialog.open(FuseConfirmationDialogComponent, {
                autoFocus: false,
                disableClose: false,
                data: {
                    title: 'alert.info',
                    template: [
                        {
                            label: 'span',
                            text: 'captures.no_captures',
                        },
                    ],
                    icon: {
                        show: true,
                        name: 'heroicons_outline:exclamation-triangle',
                        color: 'info',
                    },
                    actions: {
                        cancel: { show: true, label: 'close.label' },
                    },
                    dismissible: true,
                },
                panelClass: 'fuse-confirmation-dialog-panel',
            });
            return;
        }

        this.router.navigate(['apps/pop/status/details', status.id]);
    }

    /**
     * Change view mode
     * @param mode : 'grid' = Grid Mode, 'list' = List Mode
     */
    public toggleViewMode(mode: 'list' | 'grid'): void {
        if (this.viewMode === mode) {
            return;
        }
        this.viewMode = mode;
        this.invianFiltersService.set('viewMode', mode);
    }
}
