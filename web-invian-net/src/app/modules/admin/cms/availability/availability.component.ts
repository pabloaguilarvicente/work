/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, Input, NgZone, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { getLocaleLanguage } from '@core/translate/translate.model';
import { FuseAlertComponent } from '@fuse/components/alert';
import {
    computeOccupiedSeconds,
    FaceAvailability,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { RangeFormat } from '@invian/components/date-picker/date-picker.component';
import { InvianExportComponent, REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { FastDateFilter } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { DateDetailsDialogComponent } from '@modules/admin/cms/availability/date-details/date-details.component';
import {
    LockInfoDialogComponent,
    LockInfoDialogData,
} from '@modules/admin/cms/availability/lock-info-dialog/lock-info-dialog.component';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { ThemeService } from '@shared/services/theme.service';
import {
    addDays,
    addMonths,
    addWeeks,
    differenceInDays,
    eachDayOfInterval,
    endOfDay,
    endOfMonth,
    endOfWeek,
    formatDuration,
    isBefore,
    isSameDay,
    isSameMonth,
    isSameYear,
    startOfDay,
    startOfMonth,
    startOfWeek,
    subMonths,
    subWeeks,
} from 'date-fns';
import { assign, cloneDeep, debounce, isString, set } from 'lodash-es';
import { ApexAxisChartSeries, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';
import { map, Observable, of } from 'rxjs';

interface SeriesData {
    x: string;
    y: number;
}

export const CHART_COLORS: Record<
    'light' | 'dark',
    Record<'red' | 'red1' | 'gray' | 'green1' | 'green2' | 'green3' | 'green4', string>
> = {
    light: {
        red: '#e2445c',
        red1: '#F9E4E6',
        gray: '#e2e8f0',
        green1: '#00c875',
        green2: '#39D094',
        green3: '#71D8B3',
        green4: '#AAE0D1',
    },
    dark: {
        red: '#94293a',
        red1: '#F9E4E6',
        gray: '#484b4f',
        green1: '#00c875',
        green2: '#0EA76D',
        green3: '#1C8564',
        green4: '#2A645C',
    },
};

interface Filters {
    element_types?: string[] | null;
    unit_types?: number[] | null;
    cities?: number[] | null;
    face_types?: number[] | null;
    campaign_id?: number | null;
    ranges?: DateRange<string | null> | null;
    tags?: number[];
}

interface ExportFilters {
    element_types?: string[] | null;
    unit_types?: number[] | null;
    cities?: number[] | null;
    face_types?: number[] | null;
    campaigns?: number[] | null;
    ranges?: DateRange<string | null> | null;
    tags?: number[];
}

/**
 * Data used to make the changes of the format
 */
interface FaceAvailabilityMetadata {
    available_seconds: number;
    total_seconds: number;
    guaranteed_reproductions: number;
    impacts_per_day: number;
    arts_minimum_duration: number;
}

@Component({
    selector: 'app-availability',
    templateUrl: './availability.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatPaginatorModule,
        NgApexchartsModule,
        TranslateModule,
        FuseAlertComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianExportComponent,
        InvianDatesPipe,
        InvianFormSelectFieldComponent,
        InvianFilterOptionMenusComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
    ],
})
export class AvailabilityComponent implements OnInit, AfterViewInit {
    @ViewChild('chart') chart!: ChartComponent;
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(InvianFilterDateComponent) filterDateComponent!: InvianFilterDateComponent;

    /**
     * Faces availability data. Stores data needed to change the format of the chart
     * First array indicates the number of the row
     * Second array indicates the number of the column
     */
    private realAvailability: FaceAvailabilityMetadata[][] = [];

    private selectedFilters: Filters = {};
    private search: string | null = null;
    private readonly separator = ' | ';
    private facesCreatedMap: Map<string, string> = new Map<string, string>();
    private facesLockedMap: Map<number, LockedFaceData[]> = new Map<number, LockedFaceData[]>();
    private today = startOfDay(new Date());
    private sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public chartOptions!: Partial<ChartOptions>;
    public formGroup!: FormGroup;

    public tagFormGroup: FormGroup = new FormGroup({});
    public advanceFormGroup: FormGroup = new FormGroup({});

    public formattedCurrentDateRange = '';
    public resultsLength = 0;
    public selectedColor: 'red' | 'gray' = 'gray';
    public showTooLargeRangeError = false;
    public tagsRestoreParams = false;

    /**
     * fetchAvailability function with a debounce
     */
    private fetchAvailabilityDebounce = debounce(this.fetchFacesAvailability, 400, {
        leading: false,
        trailing: true,
    });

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

    public fastDateRanges: Map<string, DateRange<Date>> = new Map<string, DateRange<Date>>([
        ['WEEK1', this.computeRangeDates('WEEK1')],
        ['WEEK2', this.computeRangeDates('WEEK2')],
        ['MONTH1', this.computeRangeDates('MONTH1')],
        ['MONTH2', this.computeRangeDates('MONTH2')],
    ]);

    public dateRange: DateRange<Date> = this.fastDateRanges.get('WEEK1')!;

    public tagsFilterColumns: FilterColumns[] = [];

    public facesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.unit.name} `,
            captions: (row) => ` ${row.type_face.name} | ${row.city.name} `,
            settings: {
                showCaptionSelection: true,
            },
        },
        serviceParams: {
            route: 'units/faces',
            params: {
                fields: ['id', 'unit', 'type_face', 'city'],
                contains: { fields: ['unit.name'] },
                sort: { created_at: SortDirection.DESC },
            },
        },
    };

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

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'label',
            captions: 'description',
            settings: {
                showCaptionSelection: false,
            },
        },
        dataSource: [
            {
                id: 'slots',
                label: 'slots.label',
                description: 'available.slots',
            },
            {
                id: 'percentages',
                label: 'percentages.label',
                description: 'available.percentage',
            },
            {
                id: 'seconds',
                label: 'time_system.seconds',
                description: 'available.total',
            },
            {
                id: 'reproductions',
                label: 'reproductions.label',
                description: 'available.reproductions',
            },
            {
                id: 'impacts',
                label: 'impacts.label',
                description: 'available.impacts',
            },
        ],
    };

    public availabilityOptionSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'label',
        },
        dataSource: [
            {
                id: 'availability',
                label: 'availability.label',
            },
            {
                id: 'lock',
                label: 'lock.label',
            },
        ],
    };

    protected maxRange: RangeFormat = {
        amount: 18,
        unit: 'month',
    };

    protected maxDate = addMonths(new Date(), 18);

    public exportFilters: ExportFilters = {
        ranges: {
            start: Dates.format(startOfWeek(new Date(), { weekStartsOn: 1 }), DateFormat.DATE_01),
            end: Dates.format(endOfWeek(new Date(), { weekStartsOn: 1 }), DateFormat.DATE_01),
        },
    };

    public get exportReference(): keyof typeof REPORT_REFERENCES {
        return this.formGroup.controls['typeOption'].value === 'lock'
            ? 'NUCLEOOH_BLOCKED_FACES'
            : 'UNITS_FACES_AVAILABILITIES';
    }

    @Input() loading = false;
    @Input() unitFaces: Face[] = [];

    /**
     * Constructor
     */
    constructor(
        private zone: NgZone,
        private dialog: MatDialog,
        private themeService: ThemeService,
        public pageSizeService: PageSizeService,
        private translateService: TranslateService,
        private invianFiltersService: InvianFiltersService,
        private availabilityService: AvailabilityService,
        private unitsFacesService: UnitFacesService,
        private tagsService: TagsService,
        private activatedRoute: ActivatedRoute,
        private lockInfoService: LockInfoV2Service,
        private matDialog: MatDialog
    ) {
        this.formGroup = new FormGroup({
            fastDateFilter: new FormControl('WEEK1', [Validators.required]),
            chartLabelFormat: new FormControl<'percentages' | 'seconds' | 'reproductions' | 'impacts' | 'slots'>(
                'slots'
            ),
            typeOption: new FormControl<'availability' | 'lock'>('availability'),
            campaign_id: new FormControl<number | null>(null),
            face_id: new FormControl<number | null>(null),
        });

        this.activatedRoute.queryParams.subscribe((params) => {
            if (!params['startDate'] || !params['endDate'] || !params['faceId']) {
                return;
            }
            this.cleanAllFilters();

            this.dateRange = {
                start: new Date(params['startDate'] + DateFormat.START_HOUR),
                end: new Date(params['endDate'] + DateFormat.END_HOUR),
            };
            this.formGroup.controls['face_id'].setValue(parseInt(params['faceId']));
        });
    }

    public cleanAllFilters(): void {
        this.selectedFilters = {};
        this.tagFormGroup.reset();
        this.advanceFormGroup.reset();
        this.formGroup.controls['fastDateFilter'].setValue(null);
        this.invianFiltersService.remove('selectedFilters');
        this.invianFiltersService.remove('fastDateFilter');
        this.invianFiltersService.remove('dateFilterRange');
        this.invianFiltersService.remove('advancedFilter');
    }

    ngOnInit(): void {
        this.themeService.themeChange.subscribe((isDark) => {
            this.chartOptions = cloneDeep(set(this.chartOptions, 'theme.mode', isDark ? 'dark' : 'light'));
            this.setPlotOptionsColor();
        });
    }

    ngAfterViewInit(): void {
        /**
         * SetTimeout is needed to make the get unit faces call after the view is initialized to avoid
         * that  pagination is not set correctly
         */
        setTimeout(() => {
            this.recoverFilter();
            this.createTagsFilters();
            this.getUnitsFaces();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilter(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.typeOption) {
            this.formGroup.controls['typeOption'].setValue(savedFilters.typeOption);
        }

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        if (savedFilters.chartLabelFormat) {
            this.formGroup.controls['chartLabelFormat'].setValue(savedFilters.chartLabelFormat);
        }

        if (savedFilters.fastDateFilter) {
            this.formGroup.controls['fastDateFilter'].setValue(savedFilters.fastDateFilter);
        }

        if (savedFilters.dateFilterRange) {
            this.dateRange.start = new Date(savedFilters.dateFilterRange.start);
            this.dateRange.end = new Date(savedFilters.dateFilterRange.end);
        }

        this.selectedFilters = savedFilters.selectedFilters ?? this.selectedFilters;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
        this.selectedColor = savedFilters.selectedColor ?? this.selectedColor;

        this.setExportMetadata();
    }

    private setExportMetadata(): void {
        set(this.exportFilters, 'tags', this.selectedFilters.tags);
        set(this.exportFilters, 'element_types', this.selectedFilters['element_types']);
        set(this.exportFilters, 'unit_types', this.selectedFilters['unit_types']);
        set(this.exportFilters, 'cities', this.selectedFilters?.['cities']);
        set(this.exportFilters, 'face_types', this.selectedFilters?.['face_types']);
        set(
            this.exportFilters,
            'campaigns',
            this.formGroup.controls['campaign_id'].value ? [this.formGroup.controls['campaign_id'].value] : undefined
        );
        set(this.exportFilters, 'ranges', {
            start: Dates.format(this.dateRange.start, DateFormat.DATE_01),
            end: Dates.format(this.dateRange.end, DateFormat.DATE_01),
        });
    }

    /**
     * Create the advanced filters using the tags
     */
    private createTagsFilters(): void {
        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                if (!response) return;

                const children = response.data.filter((tag) => tag.parent_id);
                const parents = response.data.filter((tag) => !tag.parent_id);
                const tagsFilters: FilterColumns[] = [];

                parents.forEach((tag) => {
                    tagsFilters.push({
                        type: 'advanced',
                        filter: tag.id.toString() ?? '-',
                        label: tag.name ?? '-',
                        searchable: true,
                        cleanable: true,
                        multiple: false,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: children.filter((child) => child.parent_id === tag.id),
                    });
                });

                this.tagsFilterColumns = tagsFilters;
                this.tagsRestoreParams = true;
            },
        });
    }

    private computeMaxValue(format?: 'percentages' | 'seconds' | 'reproductions' | 'impacts' | 'slots'): number {
        switch (format) {
            case 'seconds':
                return 86400;
            case 'reproductions':
                return 8640;
            case 'impacts':
                return 1000000;
            case 'slots':
                return 100;
            default:
                return 100;
        }
    }

    private setPlotOptionsColor(format?: 'percentages' | 'seconds' | 'reproductions' | 'impacts' | 'slots'): void {
        const maxValue = this.computeMaxValue(format);
        this.chartOptions.plotOptions = cloneDeep(
            set(this.chartOptions.plotOptions!, 'heatmap.colorScale.ranges', [
                {
                    to: Infinity,
                    from: (maxValue * 3) / 4,
                    name: this.translateService.instant('occupied.label'),
                    color: this.getColor('green1'),
                },
                {
                    to: (maxValue * 3) / 4,
                    from: (maxValue * 1) / 2,
                    name: this.translateService.instant('occupied.label'),
                    color: this.getColor('green2'),
                },
                {
                    to: (maxValue * 1) / 2,
                    from: (maxValue * 1) / 4,
                    name: this.translateService.instant('occupied.label'),
                    color: this.getColor('green3'),
                },
                {
                    to: (maxValue * 1) / 4,
                    from: 0,
                    name: this.translateService.instant('occupied.label'),
                    color: this.getColor('green4'),
                },
                {
                    from: 0,
                    to: 0,
                    name: this.translateService.instant('available.label'),
                    color: this.selectedColor === 'red' ? this.getColor('red') : this.getColor('gray'),
                },
            ])
        );

        const availableColor = this.selectedColor === 'red' ? this.getColor('red') : this.getColor('gray');
        this.chartOptions = cloneDeep(
            set(
                this.chartOptions,
                'legend.markers.customHTML',
                (() => {
                    let index = 0;
                    const colors = [this.getColor('green1'), availableColor];
                    return function () {
                        const color = colors[index % colors.length];
                        index++;
                        return `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${color};"></span>`;
                    };
                })()
            )
        );

        this.invianFiltersService.set('selectedColor', this.selectedColor);
        this.invianFiltersService.set('chartLabelFormat', this.formGroup.controls['chartLabelFormat'].value);
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.getDatasource().subscribe({
            next: (response: PaginatedResponse) => {
                this.unitFaces = response.data;

                this.resultsLength = response.meta.total;

                this.initChart();

                if (reloadPagination) {
                    this.facesSelectorConfig = cloneDeep(
                        set(this.facesSelectorConfig, 'serviceParams.params', this.getFacesFilterParams())
                    );
                }

                if (this.formGroup.controls['typeOption'].value === 'lock') {
                    this.fetchFacesLocked();
                } else {
                    this.fetchAvailabilityDebounce(this.unitFaces, this.dateRange.start, this.dateRange.end);
                }
            },
        });
    }

    private getDatasource(): Observable<PaginatedResponse> {
        if (this.formGroup.controls['face_id'].value) {
            return this.unitsFacesService.getUnitFace(this.formGroup.controls['face_id'].value).pipe(
                map((response) => {
                    return {
                        data: [response.data],
                        meta: { total: 1, per_page: 1, current_page: 1, last_page: 1, from: 1, to: 1 },
                        code: 200,
                        error: false,
                        message: '',
                    };
                })
            );
        }
        return this.unitsFacesService.getUnitFaces(this.getParams());
    }

    private getFacesFilterParams(): QueryParams {
        const params: QueryParams = {
            fields: ['id', 'unit', 'type_face', 'city'],
            contains: { fields: ['unit.name'] },
            sort: { created_at: SortDirection.DESC },
        };

        return setParams(params, this.selectedFilters);
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [
                'id',
                'image_url',
                'type_element',
                'type_face.name',
                'type_face.id',
                'city',
                'unit',
                'type_unit.name',
                'type_unit.id',
                'description',
                'created_at',
                'setting',
            ],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.selectedFilters);

        this.invianFiltersService.set('selectedFilters', this.selectedFilters);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return params;
    }

    private initChart(): void {
        if (this.chartOptions) return;

        const chartOptions: Partial<ChartOptions> = {
            series: [] as ApexAxisChartSeries,
            chart: {
                height: 350,
                type: 'heatmap',
                animations: {
                    enabled: true,
                    speed: 250,
                    easing: 'linear',
                },
                toolbar: { show: false },
                events: {
                    click: (_: any, __: any, config: any) => {
                        if (config.dataPointIndex < 0 || config.seriesIndex < 0) return;

                        const date = addDays(this.dateRange.start, config.dataPointIndex);
                        const face = this.unitFaces[config.seriesIndex];

                        this.zone.run(() => {
                            if (this.formGroup.controls['typeOption'].value === 'lock') {
                                const lockedData = this.facesLockedMap.get(face.id) || [];
                                const currentDay = addDays(this.dateRange.start, config.dataPointIndex);

                                const locksForDay = this.getLocksForDay(lockedData, currentDay);

                                if (locksForDay.length === 0) {
                                    return;
                                }

                                this.openDialogToShowLock(face, date);
                            } else {
                                const availability = this.realAvailability[config.seriesIndex][config.dataPointIndex];

                                this.dialog.open(DateDetailsDialogComponent, {
                                    width: '100%',
                                    maxWidth: '750px',
                                    maxHeight: '90vh',
                                    data: {
                                        date: date,
                                        face: face,
                                        availability: availability,
                                    },
                                    autoFocus: false,
                                });
                            }
                        });
                    },
                },
            },
            grid: {
                show: false,
            },
            tooltip: {
                followCursor: true,
                theme: 'dark',
                custom: ({ series, seriesIndex, dataPointIndex, w }) => {
                    return this.customTooltip(series, seriesIndex, dataPointIndex, w);
                },
            },
            dataLabels: {
                enabled: true,
                formatter: (val: number, opts: any) => {
                    if (this.formGroup.controls['typeOption'].value === 'lock') {
                        if (val > 1) return `🔒 (${val})`;
                        if (val === 1) return '🔒';
                        return this.translateService.instant('no.label');
                    }

                    const elementType = (
                        opts.w.globals.seriesNames[opts.seriesIndex].split(this.separator) as string[]
                    )[3];

                    const vals = Numbers.format(val);

                    if (elementType.trim() === this.translateService.instant('static.label')) {
                        return val === 0
                            ? this.translateService.instant('no.label')
                            : this.translateService.instant('yes.label');
                    }

                    if (this.formGroup.controls['chartLabelFormat'].value === 'percentages') {
                        return `${Math.round(val)}%`;
                    } else if (this.formGroup.controls['chartLabelFormat'].value === 'seconds') {
                        return `${vals}s`;
                    } else if (this.formGroup.controls['chartLabelFormat'].value === 'slots') {
                        // Calcular el total de slots
                        const seriesIndex = opts.seriesIndex;
                        const dataPointIndex = opts.dataPointIndex;
                        const decimals = (num: number) => (num >= 1 ? 0 : 2);

                        if (this.realAvailability?.[seriesIndex]?.[dataPointIndex]) {
                            const metadata = this.realAvailability[seriesIndex][dataPointIndex];
                            const {
                                total_seconds,
                                available_seconds,
                                arts_minimum_duration,
                                guaranteed_reproductions,
                            } = metadata;

                            if (!arts_minimum_duration || !guaranteed_reproductions) {
                                return Numbers.toFixed(val, decimals(val)).toString();
                            }

                            const totalSlots = this.computeSlots(
                                total_seconds,
                                arts_minimum_duration,
                                guaranteed_reproductions
                            );
                            const availableSlots = this.computeSlots(
                                available_seconds,
                                arts_minimum_duration,
                                guaranteed_reproductions
                            );
                            const occupiedSlots = Numbers.toFixed(totalSlots - availableSlots, 2);

                            return `${Numbers.toFixed(occupiedSlots, decimals(occupiedSlots))}/${Numbers.toFixed(totalSlots, decimals(totalSlots))}`;
                        }

                        return Numbers.toFixed(val, decimals(val)).toString();
                    }

                    return `${vals}`;
                },

                style: {
                    colors: ['var(--fuse-text-default)'],
                },
            },
            title: {
                text: '',
                style: {
                    color: 'var(--fuse-text-default)',
                },
            },
            plotOptions: {
                heatmap: {
                    radius: 5,
                    enableShades: false,
                    colorScale: {
                        ranges: [
                            {
                                from: 0,
                                to: 0,
                                name: '',
                                color: this.getColor('gray'),
                            },
                            {
                                to: 87000,
                                from: 0.000001,
                                name: '',
                                color: this.getColor('green1'),
                            },
                        ],
                    },
                },
            },
            states: {
                active: {
                    filter: {
                        type: 'none',
                    },
                },
            },
            stroke: {
                colors: ['var(--fuse-bg-default)'],
                width: 3,
            },
            xaxis: {
                type: 'category',
                axisBorder: {
                    show: false,
                },
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    hideOverlappingLabels: true,
                    rotateAlways: false,
                    rotate: 0,
                    formatter: (val: any) => {
                        return `${Dates.format(
                            new Date(val + DateFormat.START_HOUR),
                            this.computeBestFormatDate(this.dateRange.start, this.dateRange.end)
                        )}`;
                    },
                },
                tooltip: {
                    enabled: true,
                },
                position: 'bottom',
            },
            yaxis: {
                labels: {
                    style: {
                        colors: ['var(--fuse-text-secondary)', 'var(--fuse-text-default)'],
                    },
                    minWidth: 180,
                    maxWidth: 180,
                    offsetX: 20,
                    offsetY: -8,
                    formatter: (val: any) => {
                        if (isString(val) && val.length > 0) {
                            const values = val.split(this.separator);
                            return [[values[0], values[1]].join(' | '), [values[2], values[3]].join(' | ')];
                        }
                        return `${val}`;
                    },
                    align: 'left',
                },
                axisTicks: {
                    show: false,
                },
                axisBorder: {
                    show: true,
                },
            },
            legend: {
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                    useSeriesColors: false,
                },
                customLegendItems: [
                    this.translateService.instant('occupied.label'),
                    this.translateService.instant('available.label'),
                ],
                markers: {
                    fillColors: [this.getColor('green1'), this.getColor('gray')],
                    customHTML: (() => {
                        let index = 0;
                        const colors = [this.getColor('green1'), this.getColor('gray')];
                        return function () {
                            const color = colors[index % colors.length];
                            index++;
                            return `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${color};"></span>`;
                        };
                    })(),
                } as any,
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };

        this.chartOptions = cloneDeep(chartOptions);

        setTimeout(() => {
            this.chartOptions.title = cloneDeep(chartOptions.title);
            this.setPlotOptionsColor();
        });
    }

    private customTooltip(series: any, seriesIndex: any, dataPointIndex: any, w: any): string {
        let textHtml = '';

        const xaxisLabel = Dates.format(addDays(this.dateRange.start, dataPointIndex), DateFormat.DATE_08);
        const [unitName, typeFace, unitType, elementType] = w.globals.seriesNames[seriesIndex].split(
            this.separator
        ) as string[];

        //Lock
        if (this.formGroup.controls['typeOption'].value === 'lock') {
            const face = this.unitFaces[seriesIndex];
            const lockedData = this.facesLockedMap.get(face.id) || [];
            const currentDay = addDays(this.dateRange.start, dataPointIndex);

            const locksForDay = this.getLocksForDay(lockedData, currentDay);

            const isLocked = locksForDay.length > 0;

            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel}</p>
                </div>
                <div class="w-full flex flex-row gap-3 items-center text-sm px-2">
                    <div class="flex flex-col">
                        <p>${unitName}</p>
                        <p class="text-secondary">${typeFace}</p>
                    </div>
                    <p>${unitType}</p>
                    <p>${elementType}</p>
                </div>
                <div class="w-full flex flex-col px-2 py-3 gap-2">
                    <p class="text-md font-medium">
                        ${this.translateService.instant('lock.locked')}: 
                        ${isLocked ? this.translateService.instant('yes.label') : this.translateService.instant('no.label')}
                    </p>
                </div>
            </div>
        `;
        }

        if (
            this.facesCreatedMap.has(w.globals.seriesNames[seriesIndex]) &&
            isBefore(
                startOfDay(new Date(w.config.xaxis.categories[dataPointIndex] + DateFormat.START_HOUR)),
                startOfDay(new Date(this.facesCreatedMap.get(w.globals.seriesNames[seriesIndex])!))
            )
        ) {
            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800 z-99999">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel} </p>
                </div>
                <div class="w-full flex flex-row gap-3 items-center text-sm px-2">
                    <div class="flex flex-col">
                        <p>${unitName}</p>
                        <p class="text-secondary">${typeFace}</p>
                    </div>
                    <p>${unitType}</p>
                    <p>${elementType}</p>
                </div>
               <p class="text-md p-2 font-medium">${this.translateService.instant('face.not_created_yet')}</p>
            </div>`;
        }

        const hasError = this.realAvailability[seriesIndex][dataPointIndex].total_seconds === 0;

        if (hasError) {
            const startDate = this.dateRange.start;
            const finishDate = this.dateRange.end;

            const isDigital = elementType.trim() !== this.translateService.instant('static.label');

            if (isBefore(finishDate, this.today) || isBefore(addDays(startDate, dataPointIndex), this.today)) {
                textHtml = isDigital ? this.translateService.instant('availability.no_segments_past') : '';
            } else {
                textHtml = isDigital ? this.translateService.instant('availability.no_segments') : '';
            }

            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel} </p>
                </div>
                <div class="w-full flex flex-row gap-3 items-center text-sm px-2">
                    <div class="flex flex-col">
                        <p>${unitName}</p>
                        <p class="text-secondary">${typeFace}</p>
                    </div>
                    <p>${unitType}</p>
                    <p>${elementType}</p>
                </div>
                <p class="text-md p-2 font-medium">${textHtml}</p>
            </div>`;
        }

        if (elementType === this.translateService.instant('static.label')) {
            return `
        <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
            <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                <p class="text-base font-medium">${xaxisLabel} </p>
            </div>
            <div class="w-full flex flex-row gap-3 items-center text-sm px-2">
                <div class="flex flex-col">
                    <p>${unitName}</p>
                    <p class="text-secondary">${typeFace}</p>
                </div>
                <p>${unitType}</p>
                <p>${elementType}</p>
            </div>
            <div class="w-full flex flex-col px-2 py-3 gap-2">
                <p class="text-md font-medium">${this.translateService.instant('occupied.label')}: ${
                    series[seriesIndex][dataPointIndex] > 0
                        ? this.translateService.instant('yes.label')
                        : this.translateService.instant('no.label')
                }</p>
            </div>
        </div>`;
        }

        let unit = '';
        switch (this.formGroup.controls['chartLabelFormat'].value) {
            case 'reproductions':
                unit = this.translateService.instant('reproductions.label');
                break;
            case 'impacts':
                unit = this.translateService.instant('impression.label');
                break;
            case 'slots':
                unit = this.translateService.instant('slots.label');
                break;
            case 'percentages':
                unit = '%';
                break;
            case 'seconds':
                unit = ' s';
                break;
        }

        let available = 0;
        let occupied = series[seriesIndex][dataPointIndex];

        switch (this.formGroup.controls['chartLabelFormat'].value) {
            case 'reproductions':
                available = Math.trunc(
                    this.realAvailability[seriesIndex][dataPointIndex].available_seconds /
                        this.realAvailability[seriesIndex][dataPointIndex].arts_minimum_duration
                );
                break;
            case 'impacts': {
                const availableReps = Math.trunc(
                    this.realAvailability[seriesIndex][dataPointIndex].available_seconds /
                        this.realAvailability[seriesIndex][dataPointIndex].arts_minimum_duration
                );
                const availableImp = Math.round(
                    this.realAvailability[seriesIndex][dataPointIndex].impacts_per_day *
                        ((availableReps * this.realAvailability[seriesIndex][dataPointIndex].arts_minimum_duration) /
                            86400)
                );
                available = availableImp;
                break;
            }
            case 'slots': {
                const { available_seconds, total_seconds, arts_minimum_duration, guaranteed_reproductions } =
                    this.realAvailability[seriesIndex][dataPointIndex];

                if (arts_minimum_duration && guaranteed_reproductions) {
                    const totalSlots = this.computeSlots(
                        total_seconds,
                        arts_minimum_duration,
                        guaranteed_reproductions
                    );
                    const availableSlots = this.computeSlots(
                        available_seconds,
                        arts_minimum_duration,
                        guaranteed_reproductions
                    );
                    available = availableSlots;
                    occupied = Numbers.toFixed(totalSlots - availableSlots, 2);
                } else {
                    occupied = 0;
                }
                break;
            }
            case 'percentages':
                available = Numbers.toFixed(
                    (this.realAvailability[seriesIndex][dataPointIndex].available_seconds /
                        this.realAvailability[seriesIndex][dataPointIndex].total_seconds) *
                        100,
                    2
                );
                break;
            case 'seconds':
                available = this.realAvailability[seriesIndex][dataPointIndex].available_seconds;
                break;
        }

        const decimals = (num: number) => (num >= 1 ? 0 : 2);

        const total = occupied + available;
        const availableValue = available;

        const values = {
            occupied: Numbers.toFixed(occupied, decimals(occupied)),
            available: Numbers.toFixed(availableValue, decimals(availableValue)),
            total: Numbers.toFixed(total, decimals(total)),
        };

        for (const [key, value] of Object.entries(values)) {
            textHtml += `<p class="text-md text-slate-400 font-medium">${this.translateService.instant(
                key + '.label'
            )}: ${value} ${unit} </p>`;
        }

        if (textHtml.length > 0) {
            textHtml = `<div class="w-full flex flex-col px-2 py-3 gap-2">${textHtml}</div>`;
        }

        return `
        <div class="w-max z-9999 bg-slate-800/50 rounded-sm border border-slate-800">
            <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                <p class="text-base font-medium">${xaxisLabel} </p>
            </div>
            <div class="w-full flex flex-row gap-3 items-center text-sm px-2">
                <div class="flex flex-col">
                    <p>${unitName}</p>
                    <p class="text-secondary">${typeFace}</p>
                </div>
                <p>${unitType}</p>
                <p>${elementType}</p>
            </div>
           ${textHtml}
        </div>`;
    }

    private getColor(color: 'red' | 'red1' | 'gray' | 'green1' | 'green2' | 'green3' | 'green4'): string {
        if (this.themeService.isDarkTheme) {
            return CHART_COLORS.dark[color];
        }
        return CHART_COLORS.light[color];
    }

    /**
     * Bloqueos de filtros que se aplican a un día determinado
     */
    private getLocksForDay(lockedData: LockedFaceData[], day: Date): LockedFaceData[] {
        return lockedData.filter((lock) => {
            const lockStart = startOfDay(new Date(lock.start_date + DateFormat.START_HOUR));
            const lockEnd = endOfDay(new Date(lock.finish_date + DateFormat.END_HOUR));
            return day >= lockStart && day <= lockEnd;
        });
    }

    /**
     * Calcula valores de slots a partir de segundos y configuraciones de cara
     */
    private computeSlots(seconds: number, artsMinimumDuration: number, guaranteedReproductions: number): number {
        if (!artsMinimumDuration || !guaranteedReproductions) return 0;
        return Numbers.toFixed(seconds / (artsMinimumDuration * guaranteedReproductions), 2);
    }

    /**
     * Lógica para el rango de tiempo de incremento/decremento
     */
    private shiftTimeRange(direction: 'forward' | 'backward'): void {
        this.loading = true;
        const type = this.formGroup.controls['fastDateFilter'].value;
        const newRangeDates = cloneDeep(this.dateRange);
        const sign = direction === 'forward' ? 1 : -1;

        switch (type) {
            case 'WEEK1':
                set(newRangeDates, 'start', addWeeks(newRangeDates.start, sign));
                set(newRangeDates, 'end', addWeeks(newRangeDates.end, sign));
                break;
            case 'WEEK2':
                set(newRangeDates, 'start', addWeeks(newRangeDates.start, sign * 2));
                set(newRangeDates, 'end', addWeeks(newRangeDates.end, sign * 2));
                break;
            case 'MONTH1':
                set(newRangeDates, 'start', addMonths(newRangeDates.start, sign));
                set(newRangeDates, 'end', addMonths(newRangeDates.end, sign));
                break;
            case 'MONTH2':
                set(newRangeDates, 'start', addMonths(newRangeDates.start, sign * 2));
                set(newRangeDates, 'end', addMonths(newRangeDates.end, sign * 2));
                break;
            default: {
                const daysDiff = differenceInDays(newRangeDates.end, newRangeDates.start) + 1;
                set(newRangeDates, 'start', addDays(newRangeDates.start, sign * daysDiff));
                set(newRangeDates, 'end', addDays(newRangeDates.end, sign * daysDiff));
                break;
            }
        }

        this.dateRange = cloneDeep(newRangeDates);
        this.formattedCurrentDateRange = Dates.formatRange(this.dateRange);

        if (this.formGroup.controls['typeOption'].value === 'lock') {
            this.fetchFacesLocked();
        } else {
            this.fetchAvailabilityDebounce(this.unitFaces, this.dateRange.start, this.dateRange.end);
        }
    }

    private computeChartHeight(facesLength: number): void {
        if (!this.chartOptions) return;
        this.chartOptions.chart = cloneDeep(set(this.chartOptions.chart!, 'height', facesLength * 30 + 100));
    }

    private computeRangeDates(format: string): DateRange<Date> {
        const today = new Date();

        let startDate = startOfDay(today);
        let endDate = endOfDay(today);

        switch (format) {
            case 'WEEK1':
                startDate = startOfWeek(today, { weekStartsOn: 1 });
                endDate = endOfWeek(today, { weekStartsOn: 1 });
                break;
            case 'WEEK2':
                startDate = startOfWeek(subWeeks(today, 1), { weekStartsOn: 1 });
                endDate = endOfWeek(today, { weekStartsOn: 1 });
                break;
            case 'MONTH1':
                startDate = startOfMonth(today);
                endDate = endOfMonth(today);
                break;
            case 'MONTH2':
                startDate = startOfMonth(subMonths(today, 1));
                endDate = endOfMonth(today);
                break;
        }

        return {
            start: startDate,
            end: endDate,
        };
    }

    /**
     *
     * @param faces : Face[] - Faces array from which their availability will be obtained
     * @param startDate : Date - Start date
     * @param endDate : Date - End date
     */
    private fetchFacesAvailability(faces: Face[], startDate: Date, endDate: Date): void {
        if (faces.length === 0) {
            this.realAvailability = [];
            this.chartOptions = cloneDeep(set(this.chartOptions, 'series', []));
            this.computeChartHeight(0);
            this.loading = false;
            return;
        }

        let series: ApexAxisChartSeries = [];
        const facesId: number[] = [];
        const facesIndexMap = new Map<number, number>();
        const facesCreatedMap = new Map<string, string>();
        faces.forEach((face, index) => {
            const key =
                face.unit?.name +
                this.separator +
                face.type_face?.name +
                this.separator +
                face.type_unit?.name +
                this.separator +
                this.translateService.instant(`${face.type_element}.label`);

            facesId.push(face.id);
            series.push({
                name: key,
                data: [],
            });
            facesIndexMap.set(face.id, index);
            facesCreatedMap.set(key, face.created_at!);
        });
        this.facesCreatedMap = facesCreatedMap;
        this.formattedCurrentDateRange = Dates.formatRange(this.dateRange);

        this.loading = true;

        this.availabilityService.getFacesFullAvailability(facesId, startDate, endDate, true).subscribe({
            next: (response) => {
                this.showTooLargeRangeError = false;
                if (!response) {
                    this.loading = false;
                    return;
                }

                const daysOfDiff = differenceInDays(endDate, startDate);

                this.computeChartHeight(faces.length);
                this.handleChartSize(startDate, endDate);

                this.realAvailability = Array.from({ length: faces.length }, () => {
                    return new Array(daysOfDiff + 1).fill({
                        available_seconds: 0,
                        total_seconds: 0,
                        guaranteed_reproductions: 0,
                        impacts_per_day: 0,
                        arts_minimum_duration: 0,
                    } as FaceAvailabilityMetadata);
                });

                const eachDay = eachDayOfInterval({ start: startDate, end: endDate });

                Object.values(response.data).forEach((faceAvailability) => {
                    const index = facesIndexMap.get(faceAvailability[0].units_faces_id)!;

                    series = cloneDeep(
                        set(
                            series,
                            `${index}.data`,
                            this.generateChartRow(eachDay, faceAvailability, index, faces[index])
                        )
                    );
                });

                this.chartOptions = cloneDeep(set(this.chartOptions, 'series', series));

                this.chartOptions = cloneDeep(
                    set(
                        this.chartOptions,
                        'xaxis.categories',
                        eachDay.map((date) => Dates.format(startOfDay(date), DateFormat.DATE_01))
                    )
                );

                this.setPlotOptionsColor(this.formGroup.controls['chartLabelFormat'].value);

                this.loading = false;
            },
            error: () => {
                this.loading = false;
                this.showTooLargeRangeError = true;
            },
        });
    }

    private computeBestFormatDate(startDate: Date, endDate: Date): DateFormat {
        if (!isSameYear(startDate, endDate)) {
            return DateFormat.DATE_03;
        } else if (!isSameMonth(startDate, endDate)) {
            return DateFormat.DATE_04;
        }

        return DateFormat.DATE_05;
    }

    /**
     * Generate chart row, add 0 to the value if there is no availability or add the value of the availability
     * if it exists
     * @param eachDay : Date[] - Each column of the row
     * @param availability : FaceAvailability[] - Face array availability
     * @param index : number - Index of the row of the heat map
     * @param face: Face - Face object
     * @returns
     * {
     *     x : string // label
     *     y : number // value
     * } - Heatmap row
     */
    private generateChartRow(
        eachDay: Date[],
        availability: FaceAvailability[],
        index: number,
        face: Face
    ): SeriesData[] {
        const data: any[] = [];
        const isStatic = isString(face.type_element) && face.type_element === 'static';

        eachDay.forEach((day, i) => {
            let y = 0;
            if (availability[0]) {
                y = this.getYValue(
                    this.formGroup.controls['chartLabelFormat'].value,
                    day,
                    availability[0],
                    isStatic,
                    face.setting?.arts_minimum_duration,
                    face.setting?.guaranteed_reproductions
                );

                // If there is data on the current column date
                if (y !== -1) {
                    this.realAvailability[index][i] = {
                        available_seconds: availability[0].available_seconds,
                        total_seconds: availability[0].total_seconds,
                        guaranteed_reproductions: face.setting?.guaranteed_reproductions || 0,
                        impacts_per_day: face.setting?.impacts_per_day || 0,
                        arts_minimum_duration: face.setting?.arts_minimum_duration || 0,
                    };

                    availability.shift();
                }
            }

            data.push({
                x: Dates.format(day, DateFormat.DATE_01),
                y: y > 0 ? y : 0,
            });
        });

        return data;
    }

    /**
     * Compute the value of the Y axis of the heatmap and transforms the value depending on the format,
     * if the face does not have a valid value for the date, it returns -1
     * @param formatNumber : 'percentages' | 'seconds' | 'reproductions' | 'impacts' - Format of the number
     * @param currentColumnDate : Date - Date of the current column
     * @param availability : FaceAvailability - Face availability
     * @returns number : value of the Y axis
     */
    private getYValue(
        formatNumber: 'percentages' | 'seconds' | 'reproductions' | 'impacts' | 'slots',
        currentColumnDate: Date,
        availability: FaceAvailability,
        isStatic: boolean,
        artsMinimumDuration?: number,
        guaranteedReproductions?: number
    ): number {
        const availabilityDate = new Date(Dates.startOrEnd('start', availability.date));

        // There is no data for the current column date
        if (!isSameDay(currentColumnDate, availabilityDate)) {
            return -1;
        }

        const occupiedSeconds = computeOccupiedSeconds(availability.total_seconds, availability.available_seconds);

        if (formatNumber === 'seconds') {
            if (isStatic) {
                return occupiedSeconds === 0 ? 0 : 86400;
            }
            return occupiedSeconds;
        }

        if (formatNumber === 'reproductions') {
            if (isStatic) {
                return occupiedSeconds === 0 ? 0 : 1;
            }
            if (!artsMinimumDuration) {
                return 0;
            }

            const totalReps = Math.trunc(availability.total_seconds / artsMinimumDuration);
            const availableRep = Math.trunc(availability.available_seconds / artsMinimumDuration);

            const occupied = totalReps - availableRep;
            return isNaN(occupied) ? 0 : occupied;
        }

        if (formatNumber === 'impacts') {
            if (isStatic) {
                return occupiedSeconds === 0 ? 0 : 86400;
            }
            return occupiedSeconds;
        }

        if (formatNumber === 'slots') {
            if (isStatic) {
                return occupiedSeconds === 0 ? 0 : 100;
            }

            if (!artsMinimumDuration || !guaranteedReproductions) {
                return 0;
            }

            const totalSlots = this.computeSlots(
                availability.total_seconds,
                artsMinimumDuration,
                guaranteedReproductions
            );
            const occupiedSlots = this.computeSlots(occupiedSeconds, artsMinimumDuration, guaranteedReproductions);

            if (totalSlots === 0) return 0;

            return Numbers.toFixed((occupiedSlots / totalSlots) * 100, 2);
        }

        if (availability.total_seconds > 0) {
            return (occupiedSeconds / availability.total_seconds) * 100;
        } else {
            return 0;
        }
    }

    private handleChartSize(startDate: Date, endDate: Date): void {
        if (!this.chartOptions) return;
        const chart = document.getElementById('chart');
        const width = chart?.offsetWidth ?? 0 - 180;

        const daysDiff = differenceInDays(endDate, startDate);

        this.chartOptions.dataLabels = cloneDeep(set(this.chartOptions.dataLabels!, 'enabled', width >= daysDiff * 30));
    }

    public changeAvailableColor(color: 'red' | 'gray'): void {
        this.selectedColor = color;
        this.setPlotOptionsColor();
    }

    private applyCampaignSelection(data: Partial<Campaign>): void {
        set(this.selectedFilters, 'campaign_id', this.formGroup.controls['campaign_id'].value);
        set(this.selectedFilters, 'assigned_campaign', true);

        const campaignStart = new Date(data.start_date + DateFormat.START_HOUR);
        const campaignEnd = new Date(data.finish_date + DateFormat.END_HOUR);

        // Actualizar dateRange con las fechas de la campaña
        set(this.dateRange, 'start', campaignStart);
        set(this.dateRange, 'end', campaignEnd);

        // Limpiar fast date filter
        this.formGroup.controls['fastDateFilter'].setValue(null);
        this.invianFiltersService.remove('fastDateFilter');
        this.invianFiltersService.remove('dateFilterSegment');

        this.invianFiltersService.set('dateFilterRange', {
            start: data.start_date + DateFormat.START_HOUR,
            end: data.finish_date + DateFormat.END_HOUR,
        });

        // Actualizar el label del rango de fechas
        this.formattedCurrentDateRange = Dates.formatRange(this.dateRange);
    }

    private updateFilterDateComponent(data: Partial<Campaign>): void {
        if (!this.filterDateComponent) return;

        const comp = this.filterDateComponent;
        const controls = comp['formGroup']?.controls ?? {};
        const campaignStart = new Date(data.start_date + DateFormat.START_HOUR);
        const campaignEnd = new Date(data.finish_date + DateFormat.END_HOUR);

        // Limpiar los períodos y segmentos seleccionados
        if (controls['periods']) {
            controls['periods'].reset();
        }
        if (controls['segments']) {
            controls['segments'].reset();
            controls['segments'].disable();
        }
        if (controls['fastDate']) {
            controls['fastDate'].reset();
        }

        // Limpiar las propiedades
        comp['selectedPeriod'] = null;
        comp['selectedSegment'] = null;
        comp['fastDateSelected'] = null;
        comp['currentSegment'] = undefined;
        comp['currentFastDate'] = undefined;

        // Actualizar los valores del rango
        controls['start']?.setValue(campaignStart);
        controls['end']?.setValue(campaignEnd);
    }

    private getFacesBlocked(faces: number[]): Observable<ResponseI<LockedFaceData[]> | null> {
        if (faces.length === 0) return of(null);

        const params = {
            faces: faces,
            ranges: {
                start: Dates.format(this.dateRange.start, DateFormat.DATE_01),
                end: Dates.format(this.dateRange.end, DateFormat.DATE_01),
            },
            sort: { start_date: SortDirection.ASC },
            paginate: false,
        };
        return this.lockInfoService.getAll(params);
    }

    private fetchFacesLocked(): void {
        if (this.unitFaces.length === 0) {
            this.realAvailability = [];
            this.chartOptions = cloneDeep(set(this.chartOptions, 'series', []));
            this.computeChartHeight(0);
            this.loading = false;
            return;
        }

        this.formattedCurrentDateRange = Dates.formatRange(this.dateRange);

        this.loading = true;

        const staticFacesId = new Set<number>();

        // Filtrar solo las caras estáticas para obtener bloqueos
        this.unitFaces.forEach((face) => {
            if (face.type_element === 'static') {
                staticFacesId.add(face.id);
            }
        });

        // Si no hay caras estáticas, limpiar el mapa de bloqueos y generar el gráfico directamente
        if (staticFacesId.size === 0) {
            this.facesLockedMap.clear();
            this.generateLockChart();
            this.loading = false;
            return;
        }

        this.getFacesBlocked(Array.from(staticFacesId)).subscribe({
            next: (response) => {
                this.facesLockedMap.clear();

                if (response) {
                    // Agrupar locks por face_id y fecha (solo para caras estáticas)
                    response.data.forEach((lockedFace) => {
                        const faceId = lockedFace.face.id;

                        const faceLockedMap = this.facesLockedMap.get(faceId) ?? [];
                        faceLockedMap.push(lockedFace);

                        this.facesLockedMap.set(faceId, faceLockedMap);
                    });
                }

                this.generateLockChart();
                this.loading = false;
            },
            error: () => {
                this.loading = false;
                this.showTooLargeRangeError = true;
            },
        });
    }

    private generateLockChart(): void {
        const eachDay = eachDayOfInterval({ start: this.dateRange.start, end: this.dateRange.end });
        const series: ApexAxisChartSeries = [];

        this.computeChartHeight(this.unitFaces.length);
        this.handleChartSize(this.dateRange.start, this.dateRange.end);

        this.unitFaces.forEach((face) => {
            const key =
                face.unit?.name +
                this.separator +
                face.type_face?.name +
                this.separator +
                face.type_unit?.name +
                this.separator +
                this.translateService.instant(`${face.type_element}.label`);

            const lockedData = this.facesLockedMap.get(face.id) || [];
            const chartData: SeriesData[] = [];

            eachDay.forEach((day) => {
                const dayFormatted = Dates.format(startOfDay(day), DateFormat.DATE_01);

                const locksForDay = this.getLocksForDay(lockedData, day);

                const lockCount = locksForDay.length;

                chartData.push({
                    x: dayFormatted,
                    y: lockCount > 0 ? lockCount : 0,
                });
            });

            series.push({
                name: key,
                data: chartData,
            });
        });

        this.chartOptions = cloneDeep(set(this.chartOptions, 'series', series));
        this.chartOptions = cloneDeep(
            set(
                this.chartOptions,
                'xaxis.categories',
                eachDay.map((date) => Dates.format(startOfDay(date), DateFormat.DATE_01))
            )
        );

        this.updateLockColors();
    }

    private updateLockColors(): void {
        this.chartOptions.plotOptions = cloneDeep(
            set(this.chartOptions.plotOptions!, 'heatmap.colorScale.ranges', [
                {
                    from: 1,
                    to: Infinity,
                    name: this.translateService.instant('lock.locked'),
                    color: this.getColor('green4'),
                },
                {
                    from: 0,
                    to: 0,
                    name: this.translateService.instant('lock.unlocked'),
                    color: this.getColor('gray'),
                },
            ])
        );

        this.chartOptions = cloneDeep(
            set(this.chartOptions, 'legend.markers.fillColors', [this.getColor('green4'), this.getColor('gray')])
        );

        this.chartOptions = cloneDeep(
            set(this.chartOptions, 'legend.customLegendItems', [
                this.translateService.instant('lock.locked'),
                this.translateService.instant('lock.unlocked'),
            ])
        );
    }

    private openDialogToShowLock(face: Face, date: Date): void {
        const lockedData = this.facesLockedMap.get(face.id) || [];

        if (lockedData.length === 0) {
            return;
        }

        const locksForDay = this.getLocksForDay(lockedData, date);

        if (locksForDay.length === 0) {
            return;
        }

        const opportunity = lockedData[0]?.opportunity;

        this.matDialog.open(LockInfoDialogComponent, {
            width: '100%',
            maxWidth: '800px',
            autoFocus: false,
            closeOnNavigation: true,
            data: {
                opportunity: opportunity,
                faceLocked: locksForDay,
                typeService: 'media_owner',
                face: face,
                date: date,
            } as LockInfoDialogData,
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public changeAvailabilityOption(option: 'availability' | 'lock'): void {
        this.invianFiltersService.set('typeOption', option);

        if (option === 'lock') {
            this.fetchFacesLocked();
        } else {
            this.chartOptions = cloneDeep(
                set(this.chartOptions, 'legend.customLegendItems', [
                    this.translateService.instant('occupied.label'),
                    this.translateService.instant('available.label'),
                ])
            );
            this.fetchAvailabilityDebounce(this.unitFaces, this.dateRange.start, this.dateRange.end);
        }
    }

    public changeChartLabelFormat(format: 'percentages' | 'seconds' | 'reproductions' | 'impacts' | 'slots'): void {
        const series = this.chartOptions.series;

        if (series.length === 0) return;

        series?.forEach((serie: any, m: number) => {
            const data = serie.data;
            data?.forEach((row: SeriesData, n: number) => {
                const occupiedSeconds = computeOccupiedSeconds(
                    this.realAvailability[m][n].total_seconds,
                    this.realAvailability[m][n].available_seconds
                );

                const isStatic =
                    (serie.name.split(this.separator) as string[])[3] === this.translateService.instant('static.label');

                if (format === 'percentages') {
                    if (isStatic) {
                        row.y = occupiedSeconds === 0 ? 0 : 100;
                    } else {
                        if (this.realAvailability[m][n].total_seconds > 0) {
                            row.y = (occupiedSeconds / this.realAvailability[m][n].total_seconds) * 100;
                        } else {
                            row.y = 0;
                        }
                    }
                } else if (format === 'seconds') {
                    if (isStatic) {
                        row.y = occupiedSeconds === 0 ? 0 : 86400;
                    } else {
                        row.y = occupiedSeconds;
                    }
                } else if (format === 'reproductions') {
                    if (isStatic) {
                        row.y = occupiedSeconds === 0 ? 0 : 1;
                    } else {
                        const totalReps = Math.trunc(
                            this.realAvailability[m][n].total_seconds /
                                this.realAvailability[m][n].arts_minimum_duration
                        );
                        const availableRep = Math.trunc(
                            this.realAvailability[m][n].available_seconds /
                                this.realAvailability[m][n].arts_minimum_duration
                        );

                        const occupied = totalReps - availableRep;
                        row.y = isNaN(occupied) ? 0 : occupied;
                    }
                } else if (format === 'impacts') {
                    if (isStatic) {
                        row.y = occupiedSeconds === 0 ? 0 : 86400;
                    } else {
                        row.y = occupiedSeconds;
                    }
                } else if (format === 'slots') {
                    if (isStatic) {
                        row.y = occupiedSeconds === 0 ? 0 : 1;
                    } else {
                        const { arts_minimum_duration, guaranteed_reproductions } = this.realAvailability[m][n];
                        const occupiedSlots = this.computeSlots(
                            occupiedSeconds,
                            arts_minimum_duration,
                            guaranteed_reproductions
                        );
                        row.y = isNaN(occupiedSlots) ? 0 : occupiedSlots;
                    }
                }
            });
        });

        this.setPlotOptionsColor(format);
        this.chartOptions = cloneDeep(set(this.chartOptions, 'series', series));
    }

    /**
     * Decrement the range of dates select based on the type of separation selected
     */
    public decrementTimeRange(): void {
        this.shiftTimeRange('backward');
    }

    public formatLabel(label: string): string {
        let duration = {
            weeks: 1,
            months: 0,
        };
        switch (label) {
            case 'WEEK1':
                duration = {
                    weeks: 1,
                    months: 0,
                };
                break;
            case 'WEEK2':
                duration = {
                    weeks: 2,
                    months: 0,
                };
                break;
            case 'MONTH1':
                duration = {
                    weeks: 0,
                    months: 1,
                };
                break;
            case 'MONTH2':
                duration = {
                    weeks: 0,
                    months: 2,
                };
                break;
        }

        return formatDuration(duration, {
            format: ['months', 'weeks'],
            locale: getLocaleLanguage(),
            zero: false,
        });
    }

    public getSearch(search: string | null): void {
        this.search = search;
        this.getUnitsFaces(true);
    }

    /**
     * Increment the range of dates select based on the type of range date selected
     */
    public incrementTimeRange(): void {
        this.shiftTimeRange('forward');
    }

    public onTagsFilterChange(values: Record<number, number>): void {
        const tags: number[] = [];

        for (const key in values) {
            if (!isNaN(parseInt(key)) && values[key] !== null) {
                tags.push(values[key]);
            }
        }

        set(this.selectedFilters, 'tags', tags);

        this.getUnitsFaces(true);
        this.setExportMetadata();
    }

    public onFaceChange(): void {
        this.getUnitsFaces(true);
    }

    public onCampaignChange(data: Partial<Campaign> | null): void {
        this.formGroup.controls['face_id'].setValue(null);

        if (!data) {
            set(this.selectedFilters, 'campaign_id', undefined);
            set(this.selectedFilters, 'assigned_campaign', undefined);

            this.dateRange = this.fastDateRanges.get('WEEK1')!;

            this.formGroup.controls['fastDateFilter'].setValue('WEEK1');
            this.invianFiltersService.set('fastDateFilter', 'WEEK1');

            this.invianFiltersService.remove('dateFilterRange');
            this.invianFiltersService.remove('dateFilterSegment');

            this.getUnitsFaces(true);
            this.setExportMetadata();

            return;
        }

        this.applyCampaignSelection(data);
        this.updateFilterDateComponent(data);

        this.getUnitsFaces(true);
        this.setExportMetadata();
    }

    /**
     * Handle event when user select filters
     * @param value : any - filters to apply
     */
    public onFilterMenuChange(values: any): void {
        assign(this.selectedFilters, values);

        this.getUnitsFaces(true);
        this.setExportMetadata();
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getUnitsFaces();
    }

    /**
     * Handle type of range date by setting dates values and fetching the availability
     * of faces on the range date selected
     */
    public onRangeDatesChange(data: FastDateFilter<Date>): void {
        if (!data.range) return;

        this.dateRange = data.range;

        if (data.label === 'custom') {
            this.formGroup.controls['fastDateFilter'].setValue(null);
        } else {
            this.formGroup.controls['fastDateFilter'].setValue(data.label);
        }

        if (this.formGroup.controls['typeOption'].value === 'lock') {
            this.fetchFacesLocked();
        } else {
            this.fetchAvailabilityDebounce(this.unitFaces, this.dateRange.start, this.dateRange.end);
        }

        this.setExportMetadata();
    }
}
