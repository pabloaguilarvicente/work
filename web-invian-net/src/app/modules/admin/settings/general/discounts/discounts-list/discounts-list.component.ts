import { LowerCasePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DiscountsService } from '@modules/admin/settings/general/discounts/discounts.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { assign, cloneDeep, set } from 'lodash-es';

interface Filters {
    status?: string;
    tier_criterion?: string;
    discount_categories?: string[];
}

@Component({
    selector: 'app-discounts-list',
    templateUrl: './discounts-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianNumbersPipe,
    ],
})
export class DiscountsListComponent implements OnInit {
    public resultsLength = 0;

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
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
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'category.name', label: 'category.label' },
            cell: 'category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'tier_criterion', label: 'tier_criterion.label' },
            cell: 'tier_criterion',
            type: 'template',
            sortable: true,
            hide: { label: 'tier_criterion.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'number_tiers', label: 'tiers.label' },
            cell: 'number_tiers',
            type: 'text',
            sortable: true,
            hide: { label: 'tiers.label', visible: true },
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
        route: 'discounts',
        params: {
            fields: [],
            contains: { fields: ['name'] },
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'status',
            label: 'status.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            dataSource: [
                {
                    id: 'active',
                    name: 'active.label',
                },
                {
                    id: 'inactive',
                    name: 'inactive.label',
                },
                {
                    id: 'expired',
                    name: 'expired.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'tier_criterion',
            label: 'tier_criterion.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'prices_range',
                    name: 'price.range',
                },
                {
                    id: 'percentage_range',
                    name: 'percentage.range',
                },
                {
                    key: 'products_quantity',
                    name: 'products.quantity',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'discount_categories',
            label: 'discount_categories.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: 'description',
            },
            serviceParams: {
                route: 'discounts/categories',
                params: {
                    fields: ['id', 'name', 'description'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private invianFiltersService: InvianFiltersService,
        private discountsService: DiscountsService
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
     * Handle range dates change
     * @param value : DateRange<Date> - range dates value
     */
    public onRangeDatesChange(value: DateRange<Date> | null): void {
        const ranges: DateRange<string | null> = {
            start: null,
            end: null,
        };

        if (value) {
            ranges.start = Dates.format(value.start, DateFormat.DATE_01);
            ranges.end = Dates.format(value.end, DateFormat.DATE_01);
        }

        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.range', ranges));
    }

    public getSelection(values: Filters): void {
        assign(this.serviceParams.params, values);
        this.serviceParams = cloneDeep(this.serviceParams);
    }

    public onSelectRow(id: number): void {
        this.router.navigate(['settings/general/discounts/details', id]);
    }

    public onDeleteRow(id: number): void {
        this.discountsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
