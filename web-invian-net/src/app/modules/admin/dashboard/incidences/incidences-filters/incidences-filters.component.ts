import { Component, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { subYears } from 'date-fns';

@Component({
    selector: 'incidences-filters',
    templateUrl: './incidences-filters.component.html',
    imports: [
        TranslateModule,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
    ],
})
export class IncidencesFiltersComponent implements OnInit {
    public formGroup!: FormGroup;

    public settingsImpactsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: true,
                name: 'impacts_kpi.yes',
            },
            {
                key: false,
                name: 'impacts_kpi.no',
            },
        ],
    };

    public categorySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'incidences/categories',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public settingsUserFilter: SelectorConfig = {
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
    };

    public defaultRangeDateSelected: DateRange<Date> = {
        start: new Date(new Date().getFullYear(), 0, 1),
        end: new Date(),
    };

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
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'diagnostics',
            label: 'diagnostic.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'diagnostics',
                params: {
                    fields: ['id', 'name'],
                    paginate: false,
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
        {
            type: 'fast',
            filter: 'types',
            label: 'type.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'connection_network',
                    name: 'automatics.label',
                },
                {
                    key: 'black_list',
                    name: 'black_list.label',
                },
                {
                    key: 'camera',
                    name: 'camera.label',
                },
                {
                    key: 'connection_cms',
                    name: 'connection_cms.label',
                },
                {
                    key: 'connection_pc',
                    name: 'connection_pc.label',
                },
                {
                    key: 'manual',
                    name: 'manual.label',
                },
                {
                    key: 'schedule',
                    name: 'schedule.label',
                },
                {
                    key: 'screen',
                    name: 'screen.label',
                },
                {
                    key: 'white_list',
                    name: 'white_list.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'units',
            label: 'units.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: 'type_unit.name',
            },
            serviceParams: {
                route: 'units',
                params: {
                    fields: ['id', 'name', 'type_unit.name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
    ];

    @Input() restoreKey!: string;

    /**
     * Constructor
     */
    constructor(private incidencesService: IncidencesService) {}

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            indicator: new FormControl<boolean | null>(true),
            types_elements: new FormControl<string | null>(null),
            users: new FormControl<number[] | null>(null),
            ranges: new FormControl<DateRange<string> | null>({
                start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
                end: Dates.format(new Date(), DateFormat.DATE_01),
            }),
            unit_types: new FormControl<number | null>(null),
            diagnostics: new FormControl<number | null>(null),
            types: new FormControl<string | null>(null),
            units: new FormControl<number[] | null>(null),
            categories: new FormControl<number[] | null>(null),
            tab: new FormControl<string | null>(this.restoreKey),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSelectionChange(): void {
        this.incidencesService.params = this.formGroup.value;
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            this.formGroup.controls['ranges'].setValue(undefined);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            };
            this.formGroup.controls['ranges'].setValue(ranges);
        }

        this.incidencesService.params = this.formGroup.value;
    }
}
