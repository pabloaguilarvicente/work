/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { computeBestPeriod } from '@invian/components/chart/chart.model';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { COLORS, generateRandomColor } from '@invian/pipes/contrast-color/color.model';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { DasboardGeneralGroupingType, DashboardGeneralValue } from '@modules/admin/dashboard/general/general.model';
import { DashboardGeneralService } from '@modules/admin/dashboard/general/general.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import {
    addDays,
    addMonths,
    addWeeks,
    differenceInDays,
    eachDayOfInterval,
    eachMonthOfInterval,
    eachWeekOfInterval,
    endOfDay,
    format,
    startOfDay,
    subYears,
} from 'date-fns';
import { cloneDeep, groupBy, isNil, keyBy, set, zip } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

interface XAxis {
    color?: string;
    data: {
        x: string;
        y: number;
        fillColor: string;
        metadata: any;
    }[];
    name?: string;
}

interface ExportFilters {
    type?: string;
    grouped_by?: string;
    period?: string | null;
    range_column?: string;
    ranges?: {
        start: string;
        end: string;
    };
}

@Component({
    selector: 'invian-dashboard-general',
    templateUrl: './general.component.html',
    imports: [
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        NgApexchartsModule,
        InvianBreadCrumbComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        InvianExportComponent,
    ],
})
export class DashboardGeneralComponent implements OnInit {
    private colors: string[] = [];
    private columnColor = new Map<string, string>();
    private seriesMetadata: any[] = [];
    /**
     * Maximum number of series per column
     * Higher numbers can cause performance issues
     */
    private readonly MAX_SERIES_PER_COLUMN = 25;

    public chartOptions?: ApexOptions;
    private currencyCode: string = Currencies.getCurrency();
    public dashboardGroupingType: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: DasboardGeneralGroupingType.GENERAL,
                name: 'campaigns.label',
            },
            {
                id: DasboardGeneralGroupingType.OPERATION_TYPE,
                name: 'operation.label',
            },
            {
                id: DasboardGeneralGroupingType.ADVERTISERS,
                name: 'advertisers.label',
            },
            {
                id: DasboardGeneralGroupingType.CAMPAIGN_ORIGIN,
                name: 'campaigns.origin',
            },
            {
                id: DasboardGeneralGroupingType.SALES_EXECUTIVE,
                name: 'sales_executives.label',
            },
            {
                id: DasboardGeneralGroupingType.UNIT_TYPE,
                name: 'unit_types.label',
            },
            {
                id: DasboardGeneralGroupingType.CITY,
                name: 'cities.label',
            },
            {
                id: DasboardGeneralGroupingType.ELEMENT_TYPE,
                name: 'element_types.label',
            },
        ],
    };
    public dashboardTitle = 'dashboard.label';
    public fastDateTitle = 'created_date.label';
    public formGroup: FormGroup;
    private groupingTypeByKpiMap = new Map<string, Set<string>>([
        [DasboardGeneralGroupingType.CITY, new Set([KPIs.FACES])],
        [DasboardGeneralGroupingType.UNIT_TYPE, new Set([KPIs.FACES])],
        [DasboardGeneralGroupingType.ELEMENT_TYPE, new Set([KPIs.FACES])],
        [DasboardGeneralGroupingType.OPERATION_TYPE, new Set([KPIs.SALES, KPIs.FACES])],
        [DasboardGeneralGroupingType.ADVERTISERS, new Set([KPIs.SALES])],
        [DasboardGeneralGroupingType.CAMPAIGN_ORIGIN, new Set([KPIs.SALES])],
        [DasboardGeneralGroupingType.SALES_EXECUTIVE, new Set([KPIs.SALES])],
        [DasboardGeneralGroupingType.GENERAL, new Set([KPIs.SALES])],
    ]);
    public kpiConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: KPIs.SALES,
                name: 'campaigns.sales',
            },
            {
                id: KPIs.FACES,
                name: 'faces.sales',
            },
        ],
    };
    public loading = true;
    private params: QueryParams = {
        ranges: {
            start: `${Dates.format(subYears(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        },
        period: 'month',
        range_column: 'created_at',
        grouped_by: DasboardGeneralGroupingType.GENERAL,
        sort: {
            date: SortDirection.ASC,
        },
    };
    public periodSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            disable: (value: any) => {
                const startDate = new Date(this.params['ranges'].start);
                const endDate = new Date(this.params['ranges'].end);
                const diff = differenceInDays(endDate, startDate);

                switch (value.id) {
                    case 'day':
                        return diff > 50;
                    case 'week':
                        return diff > 350;
                    case 'month':
                        return diff > 1500;
                }

                return false;
            },
            tooltip: (value: any) => {
                const startDate = new Date(this.params['ranges'].start);
                const endDate = new Date(this.params['ranges'].end);
                const diff = differenceInDays(endDate, startDate);

                switch (value.id) {
                    case 'day':
                        return diff > 50 ? this.translateService.instant('range_dates.long') : '';
                    case 'week':
                        return diff > 350 ? this.translateService.instant('range_dates.long') : '';
                    case 'month':
                        return diff > 1500 ? this.translateService.instant('range_dates.long') : '';
                }

                return '';
            },
        },
        dataSource: [
            {
                id: 'day',
                name: 'time_system.day',
            },
            {
                id: 'week',
                name: 'time_system.week',
            },
            {
                id: 'month',
                name: 'time_system.month',
            },
        ],
    };
    public rangeColumnConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'created_at',
                name: 'created_date.label',
            },
            {
                id: 'start_date',
                name: 'start_date.label',
            },
        ],
    };

    public exportFilters: ExportFilters = {
        type: 'campaigns_sales',
        grouped_by: DasboardGeneralGroupingType.GENERAL,
        period: 'month',
        range_column: 'created_at',
        ranges: {
            start: `${Dates.format(subYears(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        },
    };

    constructor(
        private translateService: TranslateService,
        private themeService: ThemeService,
        private dashboardGeneralService: DashboardGeneralService
    ) {
        this.formGroup = new FormGroup({
            period: new FormControl(null),
            kpi: new FormControl('sales'),
            range_column: new FormControl('created_at'),
            grouped_by: new FormControl(DasboardGeneralGroupingType.GENERAL),
        });

        this.translateService.onLangChange.subscribe(() => {
            this.updateChart();
        });
    }

    ngOnInit(): void {
        this.translateService.get('campaigns.sales', { value: this.currencyCode }).subscribe((res: string) => {
            this.kpiConfig = cloneDeep(set(this.kpiConfig, 'dataSource[0].name', res));
        });
        const bestPeriod = computeBestPeriod(this.params['ranges'].start, this.params['ranges'].end);

        set(this.params, 'period', bestPeriod);
        this.formGroup.controls['period'].setValue(bestPeriod);
        this.reloadDashboard();
    }

    private updateChart(): void {
        if (this.chartOptions && this.chartOptions.xaxis) {
            this.chartOptions = this.initChartOptions({
                'xaxis.labels.formatter': (value: string) => {
                    switch (this.params['period']) {
                        case 'day':
                            return Dates.format(value, 'dd, MMM');

                        case 'week':
                            return Dates.format(value, DateFormat.DATE_03);

                        case 'month':
                            return Dates.format(value, DateFormat.DATE_07);

                        default:
                            return Dates.format(value, DateFormat.DATE_06);
                    }
                },
            });
        }
    }

    private setExportMetadata(): void {
        const type = this.formGroup.controls['kpi'].value === KPIs.SALES ? 'campaigns_sales' : 'faces_sales';
        set(this.exportFilters, 'type', type);
        set(this.exportFilters, 'grouped_by', this.formGroup.controls['grouped_by'].value);
        set(this.exportFilters, 'period', this.formGroup.controls['period'].value);
        set(this.exportFilters, 'range_column', this.formGroup.controls['range_column'].value);
        set(this.exportFilters, 'ranges', {
            start: `${Dates.format(this.params['ranges'].start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(this.params['ranges'].end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        });
    }

    /**
     * Fetches the dashboard data for the sales KPI
     */
    public getDashboardCampaignsSales(): void {
        this.loading = true;

        this.dashboardGeneralService.getDashboardCampaignsSales(this.params).subscribe((response) => {
            this.seriesMetadata = [];

            const series: XAxis[] = this.convertDataToSeries(response.data);

            const categories = this.computeLabels(series);

            this.chartOptions = this.initChartOptions({
                series: series,
                'xaxis.categories': categories,
                'legend.show': this.params['grouped_by'] !== DasboardGeneralGroupingType.GENERAL,
            });

            const customLegentsItems = this.getLegends(response.data);

            this.chartOptions = cloneDeep(
                set(this.chartOptions, 'legend.customLegendItems', customLegentsItems.labels)
            );
            this.chartOptions = cloneDeep(
                set(this.chartOptions, 'legend.markers.fillColors', customLegentsItems.colors)
            );

            this.chartOptions = cloneDeep(this.chartOptions);

            this.loading = false;
        });
    }

    /**
     * Fetches the dashboard data for the faces KPI
     */
    public getDashboardFacesSales(): void {
        this.loading = true;

        this.dashboardGeneralService.getDashboardFacesSales(this.params).subscribe((response) => {
            this.seriesMetadata = [];
            const series: XAxis[] = this.convertDataToSeries(response.data);

            const categories = this.computeLabels(series);

            this.chartOptions = this.initChartOptions({
                series: series,
                'xaxis.categories': categories,
                'legend.show': this.params['grouped_by'] !== DasboardGeneralGroupingType.GENERAL,
            });

            const customLegentsItems = this.getLegends(response.data);

            this.chartOptions = cloneDeep(
                set(this.chartOptions, 'legend.customLegendItems', customLegentsItems.labels)
            );
            this.chartOptions = cloneDeep(
                set(this.chartOptions, 'legend.markers.fillColors', customLegentsItems.colors)
            );

            this.loading = false;
        });
    }

    /**
     * Handles the change of the period value
     * @param range DateRange<Date> : Selected date range
     */
    public onRangeDatesChange(range: DateRange<Date>): void {
        set(this.params, 'ranges.start', `${Dates.format(range.start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`);
        set(this.params, 'ranges.end', `${Dates.format(range.end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`);

        this.formGroup.controls['period'].setValue(null);
        this.handlePeriodChange();
        this.reloadDashboard();
        this.setExportMetadata();
    }

    /**
     * Compute the period, range column, grouped by and kpi values and reload the dashboard
     * @returns void
     */
    public reloadDashboard(): void {
        this.handlePeriodChange();
        set(this.params, 'range_column', this.formGroup.controls['range_column'].value);
        set(this.params, 'grouped_by', this.formGroup.controls['grouped_by'].value);

        if (this.formGroup.controls['range_column'].value === 'start_date') {
            this.fastDateTitle = 'start_date.label';
        } else {
            this.fastDateTitle = 'created_date.label';
        }

        const kpis = this.groupingTypeByKpiMap.get(this.formGroup.controls['grouped_by'].value) ?? new Set<string>([]);

        this.computeKpiDataSource();

        if (!kpis.has(this.formGroup.controls['kpi'].value)) {
            if (kpis.size > 1) {
                this.formGroup.controls['kpi'].setValue(null);
                this.setExportMetadata();
                return;
            }

            // If there is only one KPI available for the selected grouped by value, set it automatically.
            // SetTimeout is used because of the children component that used dataSource detects the change after the formControl value is set.
            // which caused the value to be seen as null.
            setTimeout(() => {
                this.formGroup.controls['kpi'].setValue(Array.from(kpis)[0]);
                this.dashboardDataRouter(this.formGroup.controls['kpi'].value);
                this.setExportMetadata();
            });
            return;
        }

        this.dashboardDataRouter(this.formGroup.controls['kpi'].value);
        this.setExportMetadata();
    }

    /**
     * Compute the dashboard title based on the KPI and grouped by values
     */
    private computeDashboardTitle(): void {
        this.translateService.get('campaigns.sales', { value: this.currencyCode }).subscribe((res: string) => {
            if (this.formGroup.controls['kpi'].value === 'sales') {
                this.dashboardTitle = res;
            } else {
                this.dashboardTitle = this.translateService.instant('faces.sales');
            }
        });

        if (
            this.formGroup.controls['grouped_by'].value &&
            this.formGroup.controls['grouped_by'].value !== DasboardGeneralGroupingType.GENERAL
        ) {
            this.dashboardTitle += ' ' + this.translateService.instant('grouping_type.grouped_by').toLowerCase() + ' ';

            switch (this.formGroup.controls['grouped_by'].value) {
                case DasboardGeneralGroupingType.OPERATION_TYPE:
                    this.dashboardTitle += this.translateService.instant('operation.label');
                    break;
                case DasboardGeneralGroupingType.ADVERTISERS:
                    this.dashboardTitle += this.translateService.instant('advertisers.label');
                    break;
                case DasboardGeneralGroupingType.CAMPAIGN_ORIGIN:
                    this.dashboardTitle += this.translateService.instant('campaigns.origin');
                    break;
                case DasboardGeneralGroupingType.SALES_EXECUTIVE:
                    this.dashboardTitle += this.translateService.instant('sales_executives.label');
                    break;
                case DasboardGeneralGroupingType.UNIT_TYPE:
                    this.dashboardTitle += this.translateService.instant('unit_types.label');
                    break;
                case DasboardGeneralGroupingType.CITY:
                    this.dashboardTitle += this.translateService.instant('cities.label');
                    break;
                case DasboardGeneralGroupingType.ELEMENT_TYPE:
                    this.dashboardTitle += this.translateService.instant('element_types.label');
                    break;
            }
        }
    }

    /**
     * Compute the KPI data source based on the grouped by value.
     * Check the groupingTypeByKpiMap
     */
    private computeKpiDataSource(): void {
        const kpis = this.groupingTypeByKpiMap.get(this.formGroup.controls['grouped_by'].value) ?? new Set<string>([]);
        this.translateService.get('campaigns.sales', { value: this.currencyCode }).subscribe((res: string) => {
            const kpiNameMap: Record<string, string> = {
                sales: res,
                faces: 'faces.sales',
            };

            this.kpiConfig = cloneDeep(
                set(
                    this.kpiConfig,
                    'dataSource',
                    Array.from(kpis).map((item) => {
                        return {
                            id: item,
                            name: kpiNameMap[item],
                        };
                    })
                )
            );
        });
    }

    /**
     * Compute the labels to be used on the dashboard based on the period value
     * @param data : DashboardGeneralValue[] - Data to be used to compute the labels
     * @param period : 'day' | 'week' | 'month' - Period value
     * @returns Matrix of labels to be used on the dashboard
     */
    private computeLabels(data: XAxis[]): string[] {
        return data[0].data.map((item) => item.x);
    }

    /**
     * Convert the data brought by the API to a series to be used on the ApexCharts.
     * With the purpose of having sorted data by column, the series array has been modified, so first
     * serie has the highers values of every day, the second serie has the second highers values of every day,
     * and so on.
     *
     * It is import to match every x value in the data array of every serie, so the data is displayed correctly.
     *
     * Every serie has an index as a name just to avoid apexchart validations.
     *
     * To change the sorting of the data, just change the sorting function on the sort method.
     *
     * @param data : DashboardGeneralValue[] - Data to be converted to series
     * @returns XAxis[] - Series to be used on the ApexCharts
     */
    private convertDataToSeries(data: DashboardGeneralValue[]): XAxis[] {
        // Agrupar por start y by.id, sumando los totales
        const groupedByStartAndUser = groupBy(data, (item) => `${item.start}_${item.by?.id}`);
        const consolidatedData = Object.values(groupedByStartAndUser).map((group) => ({
            ...group[0],
            total: group.reduce((sum, item) => sum + item.total, 0),
        }));

        const dataGroupedByDate = groupBy(consolidatedData, 'start');
        const dataGroupedByDateSorted = new Map<string, DashboardGeneralValue[]>();

        const eachParams = {
            start: startOfDay(new Date(this.params['ranges'].start)),
            end: endOfDay(new Date(this.params['ranges'].end)),
        };

        let each: Date[] = [];
        switch (this.params['period']) {
            case 'day':
                each = eachDayOfInterval(eachParams);
                break;

            case 'week':
                each = eachWeekOfInterval(eachParams, { weekStartsOn: 1 }); // Start of week on Monday
                break;

            case 'month':
                each = eachMonthOfInterval(eachParams);
                break;
        }

        // Store sorted data by every date and fill the missing dates with empty data
        each.forEach((date) => {
            const key = format(date, 'yyyy-MM-dd');
            const data = dataGroupedByDate[key];

            if (!data) {
                dataGroupedByDateSorted.set(key, []);
                return;
            }

            const sorted = data.sort((a, b) => {
                return b.total - a.total;
            });

            if (sorted.length > this.MAX_SERIES_PER_COLUMN) {
                dataGroupedByDateSorted.set(key, [
                    ...sorted.slice(0, this.MAX_SERIES_PER_COLUMN).concat([
                        {
                            by: {
                                id: 'others',
                                name: this.translateService.instant('others.label'),
                            },
                            total: sorted.slice(this.MAX_SERIES_PER_COLUMN).reduce((acc, curr) => acc + curr.total, 0),
                            start: sorted[0].start,
                            date: sorted[0].date,
                            end: sorted[0].end,
                        },
                    ]),
                ]);
                return;
            }
            dataGroupedByDateSorted.set(key, sorted);
        });

        const series: any[] = [];
        const start = each.length > 0 ? each[0] : new Date(this.params['ranges'].start);

        // Flip the values becaue ApexChart receives the data by row and not by column
        const matrix = zip(...Array.from(dataGroupedByDateSorted.values()));

        for (let i = 0; i < matrix.length; i++) {
            const data = matrix[i].map((item: DashboardGeneralValue | undefined, index: number) => {
                if (!item) {
                    return this.createEmptyColumn(start, index);
                }

                return {
                    x: item.start,
                    y: item.total,
                    fillColor: this.getColumnColor(item.by?.id),
                    metadata: item,
                };
            });
            series.push({
                name: i.toString(),
                data,
            });

            this.seriesMetadata.push(data);
        }

        const byCount = Object.keys(keyBy(consolidatedData, 'by.id')).length;
        const daysCount = each.length;

        // Fill the series with empty data if the by count is less than the series length
        if (byCount > series.length) {
            const emptySeries = new Array(byCount - series.length).fill('').map((_, index) => {
                const emptyData = new Array(daysCount).fill(0).map((_, idx) => {
                    return this.createEmptyColumn(start, idx);
                });
                this.seriesMetadata.push(emptyData);
                return {
                    name: (index + series.length).toString(),
                    data: emptyData,
                };
            });
            series.push(...emptySeries);
        }
        return series;
    }

    /**
     * Create an empty column to be used on the series
     */
    private createEmptyColumn(start: Date, index: number): any {
        let x = '';
        switch (this.params['period']) {
            case 'day':
                x = format(addDays(start, index), 'yyyy-MM-dd');
                break;
            case 'week':
                x = format(addWeeks(start, index), 'yyyy-MM-dd');
                break;
            case 'month':
                x = format(addMonths(start, index), 'yyyy-MM-dd');
                break;
        }

        return {
            x,
            y: 0,
            fillColor: 'rgba(0,0,0,0)',
            metadata: null,
        };
    }

    /**
     * Custom tooltip to be used on the ApexCharts
     * @param options : any - Options to be used on the tooltip
     * @returns string - Tooltip content
     */
    private customTooltip(options: any): string {
        const { seriesIndex, dataPointIndex } = options;
        let body = '';
        let header = '';

        switch (this.params['period']) {
            case 'day':
                header = Dates.format(this.seriesMetadata[seriesIndex][dataPointIndex].x, 'dd, MMM');
                break;
            case 'week':
                header = Dates.format(this.seriesMetadata[seriesIndex][dataPointIndex].x, DateFormat.DATE_03);
                break;
            case 'month':
                header = Dates.format(this.seriesMetadata[seriesIndex][dataPointIndex].x, DateFormat.DATE_07);
                break;
        }

        const data = cloneDeep(this.seriesMetadata).reverse();
        if (this.params['grouped_by'] !== DasboardGeneralGroupingType.GENERAL) {
            data.map((value: any) => {
                if (value[dataPointIndex].y === 0 || !value[dataPointIndex].metadata) return;

                body += `<div class="flex flex-row justify-start items-center gap-2">
                <span class="rounded-full size-3" style="background: ${this.columnColor.get(
                    value[dataPointIndex].metadata.by.id + ''
                )}"></span>
                <span>${this.getByObject(value[dataPointIndex].metadata)}:</span>
                <span>${this.formatYAxis(value[dataPointIndex].y)}</span>
            </div>`;
            });
        } else {
            body = `${this.formatYAxis(this.seriesMetadata[seriesIndex][dataPointIndex].y)}`;
        }

        if (body.length > 0) {
            body = ` <div class="flex flex-col gap-1 p-2">
            ${body}
        </div>`;
        }

        return `
    <div class="z-9999 flex flex-col gap-1">
        <div class="flex flex-col gap-1 p-2 bg-slate-900">
            ${header}
        </div>
        ${body}
    </div>`;
    }

    /**
     * Determines the service to be fetched to get the dashboard data based on the KPI value
     * @param kpi : string - KPI value
     */
    private dashboardDataRouter(kpi: string): void {
        this.colors = [...COLORS];
        this.columnColor = new Map();
        switch (kpi) {
            case KPIs.SALES:
                this.getDashboardCampaignsSales();
                break;
            case KPIs.FACES:
                this.getDashboardFacesSales();
                break;
            default:
                break;
        }

        this.computeDashboardTitle();
    }

    private formatYAxis(value: number | string): string {
        if (this.formGroup.controls['kpi'].value === KPIs.SALES) {
            return Currencies.format(value, true);
        }
        if (this.formGroup.controls['kpi'].value === KPIs.FACES) {
            return Numbers.format(value) + ' ' + this.translateService.instant('faces.label');
        }
        return Numbers.format(value);
    }

    /**
     * Get the label to be used on the dashboard based on the data
     */
    private getByObject(data: DashboardGeneralValue): string {
        if (this.params['grouped_by'] === DasboardGeneralGroupingType.SALES_EXECUTIVE) {
            return data.by.name + ' ' + data.by.lastname;
        }
        if (this.params['grouped_by'] === DasboardGeneralGroupingType.GENERAL) {
            return '';
        }
        return data.by.name;
    }

    /**
     * Create a column color for each by value
     * @param key : string | number - Key to be used to get the column color
     * @returns : string - Column color
     */
    private getColumnColor(key?: string | number): string {
        if (isNil(key)) {
            return '#008FFB';
        }

        if (this.columnColor.has(key.toString())) {
            return this.columnColor.get(key.toString()) ?? '';
        }
        const color =
            this.colors.shift() ??
            generateRandomColor({
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
            });

        this.columnColor.set(key.toString(), color);

        return color;
    }

    /**
     * Compute the legends to be used on the dashboard based on the data
     * @param data : DashboardGeneralValue[] - Response data from the API
     * @returns - Object with the labels and colors to be used on the legend
     */
    private getLegends(data: DashboardGeneralValue[]): {
        labels: string[];
        colors: string[];
    } {
        const legends = Object.values(groupBy(data, 'by.id')).filter(
            (item) => item.length > 0 && item.some((i) => i.total > 0)
        );

        if (this.params['grouped_by'] === DasboardGeneralGroupingType.GENERAL) {
            return {
                labels: [],
                colors: [],
            };
        }

        return {
            labels: legends.map((item) => this.getByObject(item[0])),
            colors: legends.map((item) => this.columnColor.get(item[0].by.id.toString()) ?? ''),
        };
    }

    /**
     * Establishes the period value in the params object based on the formGroup value
     */
    private handlePeriodChange(): void {
        if (this.formGroup.controls['period'].value) {
            set(this.params, 'period', this.formGroup.controls['period'].value);
        } else {
            const bestPeriod = computeBestPeriod(this.params['ranges'].start, this.params['ranges'].end);
            set(this.params, 'period', bestPeriod);
            this.formGroup.controls['period'].setValue(bestPeriod);
        }
    }

    /**
     * Initialize the chart options with the default values and the computed values
     * @param values : Record<string, any> - Values to be used to initialize the chart options
     * @returns ApexOptions - Chart options
     */
    private initChartOptions(values: Record<string, any>): ApexOptions {
        if (this.chartOptions) {
            const chartOptions = cloneDeep(this.chartOptions);
            for (const [key, value] of Object.entries(values)) {
                set(chartOptions, key, value);
            }

            return cloneDeep(chartOptions);
        }

        const chartOptions: ApexOptions = {
            series: [
                {
                    name: '',
                    data: [],
                },
            ],
            chart: {
                type: 'bar',
                width: '100%',
                height: 400,
                toolbar: { show: false },
                stacked: true,
                stackType: 'normal',
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '55%',
                    borderRadius: 5,
                    dataLabels: {
                        position: 'top',
                        total: {
                            enabled: true,
                            offsetX: 0,
                            formatter: (value: any) => {
                                return Numbers.formatWithUnit(value);
                            },
                            style: {
                                fontSize: '12px',
                                fontWeight: 400,
                                color: 'var(--fuse-text-secondary)',
                            },
                        },
                        hideOverflowingLabels: true,
                    },
                },
            },
            dataLabels: {
                enabled: false,
            },
            legend: {
                show: true,
                position: 'bottom',
                horizontalAlign: 'center',
                fontSize: '12px',
                showForZeroSeries: true,
                showForNullSeries: true,
                customLegendItems: [],
                labels: {
                    colors: ['var(--fuse-text-secondary'],
                },
            },
            stroke: {
                show: true,
                width: 2,
                colors: ['transparent'],
            },
            xaxis: {
                categories: [],
                position: 'bottom',
                labels: {
                    show: true,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    formatter: (value: string) => {
                        switch (this.params['period']) {
                            case 'day':
                                return Dates.format(value, 'dd, MMM');

                            case 'week':
                                return Dates.format(value, DateFormat.DATE_03);

                            case 'month':
                                return Dates.format(value, DateFormat.DATE_07);

                            default:
                                return Dates.format(value, DateFormat.DATE_06);
                        }
                    },
                    hideOverlappingLabels: true,
                    rotateAlways: false,
                    rotate: 0,
                    trim: false,
                },
            },
            yaxis: {
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    show: false,
                },
                labels: {
                    show: false,
                },
            },
            tooltip: {
                theme: 'dark',
                shared: true,
                intersect: false,
                custom: this.customTooltip.bind(this),
                cssClass: 'z-9999',
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
                palette: 'palette2',
            },
        };

        for (const [key, value] of Object.entries(values)) {
            set(chartOptions, key, value);
        }

        return cloneDeep(chartOptions);
    }
}

enum KPIs {
    SALES = 'sales',
    FACES = 'faces',
}
