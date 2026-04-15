/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe } from '@angular/common';
import { AfterViewInit, Component, input, OnDestroy, signal, ViewChild } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import {
    Columns,
    filterPredicate,
    matchesArray,
    matchesString,
    Sort,
    sortDataSource,
} from '@invian/components/table/table.models';
import { CampaignDivisionService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

interface Filters {
    element_types?: string;
    unit_types?: number[];
    face_types?: number[];
    cities?: number[];
}

@Component({
    selector: 'app-campaign-division-faces',
    templateUrl: './campaign-division-faces.component.html',
    imports: [
        AsyncPipe,
        MatTooltipModule,
        MatCheckboxModule,
        MatPaginatorModule,
        TranslateModule,
        InvianTableComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
    ],
})
export class CampaignDivisionFacesComponent implements AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = null;
    private filters: Filters = {};
    private onDestroy = new Subject<void>();
    private isAllSelected = signal(true);
    private currentDataSource: any[] = [];
    private campaignFacesSelectionMap = new Map<number, number[]>();

    public campaignFacesSelection = new Set<number>();
    public matTableDataSource = new MatTableDataSource<any>();
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public pageSize: number = this.pageSizeService.pageSize;

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'select', label: '' },
            cell: 'select',
            type: 'selectable',
            sortable: false,
            hide: { label: 'select.label', visible: true },
            settings: {
                color: 'primary',
                isSelectedColumn: () => this.isAllSelected(),
            },
        },
    ];

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'element_types',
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
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: true,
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
    ];

    public campaign = input<any>(null);

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private campaignDivisionService: CampaignDivisionService
    ) {}

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.getCampaignfaces();
            this.getCampaignFacesSelectionMap();

            // add accessors to the data source
            this.addAccessorsFilteredDataSource();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaignfaces(): void {
        this.campaignDivisionService
            .getCampaignFaces()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.matTableDataSource.data = data;
            });
    }

    private getCampaignFacesSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignFacesSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                if (!this.campaign()) return;
                this.campaignFacesSelectionMap = data;
                this.campaignFacesSelection = new Set(data.get(this.campaign().id) ?? []);
            });
    }

    private addAccessorsFilteredDataSource(): void {
        if (this.matPaginator) {
            this.matTableDataSource.paginator = this.matPaginator;
        }

        // sort the data
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);

        // filter the data
        this.matTableDataSource.filterPredicate = (data: any, filter: string) => {
            const { search, filters } = JSON.parse(filter) || {};

            return [
                // search
                () => filterPredicate(data, search, 'include', ['unit.name']),
                // element_types
                () => matchesString(data.face.type_element, filters.element_types),
                // unit_types
                () => matchesArray(data.unit.type.id, filters.unit_types),
                // face_types
                () => matchesArray(data.face.type.id, filters.face_types),
                // cities
                () => matchesArray(data.city.id, filters.cities),
            ].every((condition) => condition());
        };
    }

    private applyFilters(): void {
        this.matTableDataSource.filter = JSON.stringify({
            search: this.search,
            filters: this.filters,
        });
    }

    private setCampaignFacesSelectionMap(): void {
        if (!this.campaign()) return;
        this.campaignFacesSelectionMap.set(this.campaign().id, Array.from(this.campaignFacesSelection));
        this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
    }

    private updateAllSelected(value: boolean): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) return;

        if (value) {
            ids.forEach((id) => this.campaignFacesSelection.add(id));
        } else {
            ids.forEach((id) => this.campaignFacesSelection.delete(id));
        }

        this.setCampaignFacesSelectionMap();
        this.validateAllSelected();
    }

    private validateAllSelected(): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) {
            this.isAllSelected.set(false);
            return;
        }

        this.isAllSelected.set(Array.from(ids).every((id) => this.campaignFacesSelection.has(id)));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.matPaginator.firstPage();
        this.search = value;
        this.applyFilters();
    }

    public onFilterMenuChange(values: Filters): void {
        this.matPaginator.firstPage();
        this.filters = values;
        this.applyFilters();
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.matPaginator.firstPage();
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);
    }

    public getPaginatedDataSource(data: any[]): void {
        this.currentDataSource = data;

        this.validateAllSelected();
    }

    public selecteColumnChange(event: boolean): void {
        this.updateAllSelected(event);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
    }

    public selectCampaignFace(data: any): void {
        if (!this.campaign()) return;

        if (this.campaignFacesSelection.has(data.id)) {
            this.campaignFacesSelection.delete(data.id);
        } else {
            this.campaignFacesSelection.add(data.id);
        }

        this.setCampaignFacesSelectionMap();

        this.validateAllSelected();
    }
}
