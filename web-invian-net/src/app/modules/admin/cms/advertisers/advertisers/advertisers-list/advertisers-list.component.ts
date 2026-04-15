import { LowerCasePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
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
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { assign, cloneDeep, isNil, set } from 'lodash-es';

interface Filters {
    type?: string;
    types?: number[];
    priorities?: string;
}

@Component({
    selector: 'app-advertisers-list',
    templateUrl: './advertisers-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianExportComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class AdvertisersListComponent implements OnInit {
    public resultsLength = 0;

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public exportMetadata = {
        filters: {},
    };

    public columns: Columns[] = [
        {
            header: { key: 'is_agency', label: 'type.label' },
            cell: 'is_agency',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'icon_url', label: 'icon.label' },
            cell: 'icon_url',
            type: 'image',
            sortable: true,
            hide: { label: 'icon.label', visible: true },
            settings: {
                hidden: (row) => {
                    return !row.icon_url;
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'tin', label: 'nuit.label' },
            cell: 'tin',
            type: 'text',
            sortable: true,
            hide: { label: 'nuit.label', visible: true },
        },
        {
            header: { key: 'agency.name', label: 'agency.label' },
            cell: 'agency.name',
            type: 'text',
            sortable: true,
            hide: { label: 'agency.label', visible: true },
        },
        {
            header: { key: 'type.name', label: 'advertiser_type.label' },
            cell: 'type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser_type.label', visible: true },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'priority',
            sortable: true,
            hide: { label: 'priority.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'text',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'advertisers',
        params: {
            fields: [
                'id',
                'name',
                'tin',
                'is_agency',
                'type',
                'priority',
                'agency',
                'created_at',
                'origin',
                'icon_url',
                'reference_id',
                'enabled',
            ],
            contains: { fields: ['name', 'tin'] },
            paginate: true,
            type: 'all',
            is_reference: false,
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'type',
            label: 'type.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'advertiser',
                    name: 'advertisers.label',
                },
                {
                    key: 'agency',
                    name: 'agencies.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'types',
            label: 'advertiser_type.label',
            cleanable: true,
            multiple: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'types/advertisers',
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
            filter: 'priorities',
            label: 'priority.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'low',
                    name: 'low.label',
                },
                {
                    key: 'medium',
                    name: 'medium.label',
                },
                {
                    key: 'high',
                    name: 'high.label',
                },
            ],
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private advertisersService: AdvertisersService,
        private invianFiltersService: InvianFiltersService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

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
        set(this.exportMetadata, 'filters.type', data.type);
        set(this.exportMetadata, 'filters.types', data.types);
        set(this.exportMetadata, 'filters.priorities', data.priorities);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search value
     * @param value : string | null - search value
     */
    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    /**
     * Handle event when filter selection
     * @param values : any - filter values
     */
    public getFilters(values: Filters): void {
        assign(this.serviceParams.params, values);

        if (isNil(this.serviceParams.params?.['type'])) set(this.serviceParams, 'params.type', 'all');

        this.serviceParams = cloneDeep(this.serviceParams);
        this.setMetadata(values);
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    /**
     * Delete advertiser by id
     * @param data : any - advertiser data
     */
    public deleteAdvertiser(data: Advertiser): void {
        this.advertisersService.deleteAdvertiser(data.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    /**
     * Select advertiser and navigate to advertiser details
     * @param data : Advertiser - advertiser data
     */
    public selecteAdvertiser(data: Advertiser): void {
        if (data.is_agency) {
            this.router.navigate([`/cms/advertisers/agencies/agencies-details/${data.id}`]);
        } else {
            this.router.navigate([`/cms/advertisers/advertisers/advertisers-details/${data.id}`]);
        }
    }
}
