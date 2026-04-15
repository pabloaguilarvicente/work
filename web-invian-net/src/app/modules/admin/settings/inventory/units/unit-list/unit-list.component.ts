import { LowerCasePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { RouteUnit } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { UnitDeviceDialogComponent } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/unit-device-dialog.component';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { assign, cloneDeep, set } from 'lodash-es';

interface Filters {
    types_elements?: string;
    unit_types?: number[];
    cities?: number[];
    routes?: number[];
}

@Component({
    selector: 'app-unit-list',
    templateUrl: './unit-list.component.html',
    imports: [
        LowerCasePipe,
        RouterLink,
        MatMenuModule,
        MatIconModule,
        MatTooltipModule,
        MatButtonModule,
        TranslateModule,
        InvianTableComponent,
        InvianExportComponent,
        InvianHideOptionComponent,
        InvianBreadCrumbComponent,
        InvianOrderOptionComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
        InvianDatesPipe,
    ],
})
export class UnitListComponent implements OnInit {
    private currentDataSource: Unit[] = [];

    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public routes = new Map<number, RouteUnit>();
    public unitDevices = new Map<number, UnitDevice>();
    public rowsBeingDeleted = new Set<number>();

    public exportMetadata = {
        filters: {},
    };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: false },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'address', label: 'address.label' },
            cell: 'address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'route', label: 'route.label' },
            cell: 'route',
            type: 'template',
            sortable: false,
            hide: { label: 'route.label', visible: true },
        },
        {
            header: { key: 'current_version', label: 'invian.version' },
            cell: 'current_version',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.version', visible: false },
        },
        {
            header: { key: 'status', label: 'invian.status' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.status', visible: false },
        },
        {
            header: { key: 'last_installed_at', label: 'invian.last_installation' },
            cell: 'last_installed_at',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.last_installation', visible: false },
        },
        {
            header: { key: 'version_updated_at', label: 'invian.last_update' },
            cell: 'version_updated_at',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.last_update', visible: false },
        },
        {
            header: { key: 'schedule', label: 'schedule.label' },
            cell: 'schedule',
            type: 'template',
            sortable: false,
            hide: { label: 'schedule.label', visible: false },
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

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'types_elements',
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
                {
                    key: 'mixed',
                    name: 'mixed.label',
                },
            ],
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
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: true,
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
        {
            type: 'fast',
            filter: 'routes',
            label: 'routes.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                disable: (row) => row.type === 'faces',
                tooltip: (row) => (row.type === 'faces' ? this.translateService.instant('route.faces') : null),
            },
            serviceParams: {
                route: 'routes',
                params: {
                    fields: ['id', 'name', 'type'],
                    contains: { fields: ['name'] },
                    sort: { type: SortDirection.DESC },
                },
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'units',
        params: {
            fields: ['id', 'name', 'type_element', 'address', 'type_unit', 'city', 'description', 'created_at'],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianFiltersService: InvianFiltersService,
        private invianConfirmation: InvianConfirmationService,
        private unitTypesService: UnitsService,
        private routesService: RoutesService,
        private unitsDevicesService: UnitsDevicesService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Recover filters from local storage
     */
    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.advancedFilter) {
            this.setMetadata(savedFilters.advancedFilter);
        }
    }

    /**
     * Set metadata for export
     */
    private setMetadata(data: Filters): void {
        set(this.exportMetadata, 'filters.element_types', data.types_elements);
        set(this.exportMetadata, 'filters.unit_types', data.unit_types);
        set(this.exportMetadata, 'filters.cities', data.cities);
        set(this.exportMetadata, 'filters.routes', data.routes);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Set search value
     */
    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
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

        this.getUnitDevices();
    }

    /**
     * Handle event when filter selection
     * @param values : any - filter values
     */
    public getFilters(values: Filters): void {
        assign(this.serviceParams.params, values);
        this.serviceParams = cloneDeep(this.serviceParams);
        this.setMetadata(values);
    }

    public onSelectRow(data: Unit): void {
        this.router.navigate(['settings/inventory/units/details', data.id]);
    }

    public addUnit(): void {
        this.router.navigate(['settings/inventory/units/details']);
    }

    public deleteUnit(id: number): void {
        this.rowsBeingDeleted.add(id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.unitTypesService.deleteUnit(id).subscribe({
                        next: () => {
                            this.serviceParams = cloneDeep(this.serviceParams);
                            this.rowsBeingDeleted.delete(id);
                        },
                        error: () => {
                            this.rowsBeingDeleted.delete(id);
                        },
                    });
                } else {
                    this.rowsBeingDeleted.delete(id);
                }
            });
    }

    public getPaginatedDataSource(data: Unit[]): void {
        this.currentDataSource = data;

        this.getRoutesUnit();

        this.getUnitDevices();
    }

    private getRoutesUnit(): void {
        if (this.currentDataSource.length === 0) return;

        const ids = new Set<number>();

        this.currentDataSource.forEach((item) => {
            if (!this.routes.has(item.id)) {
                ids.add(item.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: ['id', 'unit.id', 'route'],
            units: Array.from(ids),
        };
        this.routesService.getRoutesUnits(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    this.routes.set(item.unit.id, item);
                });
            },
        });
    }

    private getUnitDevices(): void {
        const keys = ['current_version', 'status', 'last_installed_at', 'version_updated_at', 'schedule'];
        const columns = this.columns.filter((column) => keys.includes(column.header.key));

        if (!columns.some((column) => column?.hide?.visible)) return;

        if (this.currentDataSource.length === 0) return;

        this.unitDevices.clear();

        const ids = new Set<number>();

        this.currentDataSource.forEach((item) => {
            if (item.type_element !== 'static') {
                ids.add(item.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: [
                'id',
                'current_version',
                'status',
                'last_installed_at',
                'version_updated_at',
                'unit.id',
                'schedule.id',
                'schedule.name',
            ],
            units: Array.from(ids),
            paginate: false,
        };
        this.unitsDevicesService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    this.unitDevices.set(item.unit.id, item);
                });
            },
        });
    }

    public goToRoute(id?: number): void {
        this.router.navigate(['settings/general/routes/details', id]);
    }

    public openUnitDeviceDialog(unit: Unit): void {
        this.matDialog.open(UnitDeviceDialogComponent, {
            maxWidth: '700px',
            width: '100%',
            maxHeight: '90vh',
            autoFocus: false,
            data: unit,
        });
    }
}
