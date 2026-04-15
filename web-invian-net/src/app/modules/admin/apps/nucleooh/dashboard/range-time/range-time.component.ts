/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { NucleoohDashboardService } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { divideString } from '@shared/functions/divide-string';
import { QueryParams } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { endOfDay, startOfDay, subYears } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'dashboard-range-time',
    templateUrl: 'range-time.component.html',
    imports: [UpperCasePipe, MatIconModule, TranslateModule, NgApexchartsModule, InvianFilterSimpleMenusComponent],
})
export class RangeTimeComponent implements OnChanges {
    @ViewChild('chart') chart!: ChartComponent;
    chartOptions!: ApexOptions;

    resultLength = 0;
    loading = true;

    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    rangeTimeFilter: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'key',
        },
        dataSource: [
            {
                key: 'time_system.week',
                value: 'week',
            },
            {
                key: 'time_system.month',
                value: 'month',
            },
            {
                key: 'time_system.quarter',
                value: 'quarter',
            },
        ],
    };

    public formControl: FormControl = new FormControl('week');

    constructor(
        private nucleoohDashboardService: NucleoohDashboardService,
        private translateService: TranslateService,
        private themeService: ThemeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['rangeFilter']?.currentValue) {
            this.getRequestByTimeRange({
                ranges: this.rangeFilter,
            });
        }
    }

    private getRequestByTimeRange(params?: QueryParams): void {
        this.loading = true;
        this.nucleoohDashboardService.getRequestByTimeRange(params).subscribe((response) => {
            const series = response.data.map((item) => item.total);

            const xcategories = response.data.map((item) =>
                [
                    Dates.format(item.start_date + DateFormat.START_HOUR, DateFormat.DATE_03),
                    '-',
                    Dates.format(item.end_date + DateFormat.END_HOUR, DateFormat.DATE_03),
                ].join(' ')
            );

            this.chartOptions = this.initChartOptions({
                'series[0].data': series,
                'xaxis.categories': xcategories,
            });
            this.loading = false;
            this.resultLength = response.data.length;
        });
    }

    initChartOptions(values: Record<string, any>): ApexOptions {
        const chartOptions: ApexOptions = {
            series: [
                {
                    name: '',
                    data: [],
                },
            ],
            chart: {
                type: 'bar',
                height: 350,
                toolbar: { show: false },
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '55%',
                    dataLabels: {
                        position: 'top',
                    },
                },
            },
            dataLabels: {
                enabled: true,
                offsetY: -20,
                style: {
                    fontSize: '12px',
                    colors: ['var(--fuse-text-secondary)'],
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
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    formatter: (value: any) => {
                        const period = this.formControl.value;
                        const xaxis = value.split('-');
                        const start = startOfDay(Dates.unformat(xaxis[0].trim(), DateFormat.DATE_03)!);
                        const end = endOfDay(Dates.unformat(xaxis[1].trim(), DateFormat.DATE_03)!);

                        if (period === 'month') {
                            return Dates.format(start, DateFormat.DATE_07);
                        } else if (period === 'quarter') {
                            return (
                                Dates.format(start, DateFormat.DATE_07) + ' - ' + Dates.format(end, DateFormat.DATE_07)
                            );
                        } else if (period === 'week') {
                            return divideString(
                                Dates.formatRange(
                                    {
                                        start,
                                        end,
                                    },
                                    true
                                )
                            );
                        }
                        return value;
                    },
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
            fill: {
                type: 'gradient',
                gradient: {
                    shade: 'light',
                    type: 'horizontal',
                    shadeIntensity: 0.25,
                    gradientToColors: undefined,
                    inverseColors: true,
                    opacityFrom: 1,
                    opacityTo: 1,
                    stops: [50, 0, 100, 100],
                },
            },
            tooltip: {
                theme: 'dark',
                x: {
                    formatter: (val: any) => {
                        return val;
                    },
                },
                y: {
                    formatter: (val: any) => {
                        const instant = val === 1 ? 'request.label' : 'requests.label';
                        return val + ' ' + this.translateService.instant(instant);
                    },
                },
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
                palette: 'palette1',
            },
        };

        for (const [key, value] of Object.entries(values)) {
            set(chartOptions, key, value);
        }

        return cloneDeep(chartOptions);
    }

    /**
     * Handle type of range date by setting dates values and fetching the availability
     * of faces on the range date selected
     */
    public onRangeTimeChange(event: any): void {
        this.getRequestByTimeRange({
            period: event.value,
            ranges: this.rangeFilter,
        });
    }
}
