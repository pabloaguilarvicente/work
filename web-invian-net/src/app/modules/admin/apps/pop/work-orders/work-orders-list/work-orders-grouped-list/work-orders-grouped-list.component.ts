import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { WorkOrdersGrouped } from '@modules/admin/apps/pop/work-orders/work-orders-list/work-orders-grouped-list/work-orders-grouped.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { assign, cloneDeep, set } from 'lodash-es';

interface Filters {
    campaign_date?: string;
}

@Component({
    selector: 'app-work-orders-grouped-list',
    templateUrl: 'work-orders-grouped-list.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatIconModule,
        MatButtonModule,
        MatDatepickerModule,
        TranslateModule,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
    ],
})
export class WorkOrdersGroupedListComponent implements OnChanges, OnInit {
    public sort: Sort = { active: 'work_orders', direction: SortDirection.DESC };
    public dateFormControl = new FormControl<Date | null>(null);

    public columns: Columns<WorkOrdersGrouped>[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.face.type.name', label: 'face_type.label' },
            cell: 'unit.face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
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
            header: { key: 'work_orders', label: 'work_orders.total' },
            cell: 'work_orders',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.total', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'pop/v2/custom/workorders/grouped/licences',
        params: {
            fields: [],
            contains: { fields: ['unit.name'] },
        },
    };

    public filterColumns: FilterColumns[] = [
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

    @Input() search: string | null = null;
    @Output() loadData = new EventEmitter<number>();

    public filtersSelected: Filters = {};

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianFiltersService: InvianFiltersService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && !changes['search'].firstChange) {
            this.getSearch();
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

        this.filtersSelected = savedFilters.WoGroupedFiltersSelected ?? this.filtersSelected;

        if (this.filtersSelected) {
            assign(this.serviceParams.params, this.filtersSelected);

            if (this.filtersSelected.campaign_date) {
                this.dateFormControl.setValue(Dates.toDate(this.filtersSelected.campaign_date));
            }
        }
    }

    private getSearch(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', this.search));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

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
    }

    public onSelectRow(id: number): void {
        let date = null;

        if (this.dateFormControl.value) {
            date = Dates.format(this.dateFormControl.value, DateFormat.DATE_01);
        }

        this.router.navigate(['apps/pop/work-orders/grouped', id], { queryParams: { date: date } });
    }

    public getSelection(values: Filters): void {
        assign(this.serviceParams.params, values);
        this.serviceParams = cloneDeep(this.serviceParams);
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        let ranges = null;

        if (value) {
            ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01) + DateFormat.START_HOUR,
                end: Dates.format(value.end, DateFormat.DATE_01) + DateFormat.END_HOUR,
            };
        }

        set(this.serviceParams, 'params.ranges', ranges);
        this.serviceParams = cloneDeep(this.serviceParams);
    }

    public onDateChange(): void {
        let date = null;

        if (this.dateFormControl.value) {
            date = Dates.format(this.dateFormControl.value, DateFormat.DATE_01);
        }

        set(this.filtersSelected, 'campaign_date', date);
        this.invianFiltersService.set('WoGroupedFiltersSelected', this.filtersSelected);

        set(this.serviceParams, 'params.campaign_date', date);
        this.serviceParams = cloneDeep(this.serviceParams);
    }
}
