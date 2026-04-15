/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, map, merge, orderBy, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-unit-types',
    templateUrl: './unit-types.component.html',
    imports: [
        TranslateModule,
        NgApexchartsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        LowerCasePipe,
        UpperCasePipe,
        FuseAlertComponent,
    ],
})
export class UnitTypesComponent implements OnInit, OnDestroy {
    public resultLength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    private originalSeries: any = {};
    private isLoading = false;

    private params: QueryParams = {
        type_licences: 'unit',
        ranges: {
            start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        } as DateRange<string>,
        unit_types: null,
    };

    private onDestroy = new Subject<void>();

    constructor(
        private taskDashboardService: TaskDashboardService,
        private themeService: ThemeService,
        private translateService: TranslateService
    ) {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'bar',
                height: 250,
                animations: {
                    enabled: true,
                    easing: 'linear',
                    speed: 800,
                    animateGradually: {
                        enabled: true,
                        delay: 150,
                    },
                    dynamicAnimation: {
                        enabled: true,
                        speed: 350,
                    },
                },

                toolbar: {
                    show: false,
                },
            },
            colors: ['#008FFB', '#00E396', '#FEB019', '#FF4560', '#775DD0', '#546E7A', '#26a69a', '#D10CE8'],
            plotOptions: {
                bar: {
                    columnWidth: '45%',
                    distributed: true,
                },
            },
            dataLabels: {
                enabled: true,
            },
            stroke: {
                width: 0,
            },
            legend: {
                show: false,
            },
            grid: {
                show: false,
            },
            yaxis: {
                show: false,
            },
            tooltip: {
                intersect: false,
                inverseOrder: false,
                shared: false,
                followCursor: false,
                fillSeriesColor: false,
                marker: {
                    show: true,
                },
                onDatasetHover: {
                    highlightDataSeries: false,
                },
                y: {
                    formatter: function (value: any) {
                        return value;
                    },
                },

                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
            xaxis: {
                categories: [],
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    show: false,
                },
                crosshairs: {
                    show: false,
                },
                labels: {
                    style: {
                        colors: [
                            '#008FFB',
                            '#00E396',
                            '#FEB019',
                            '#FF4560',
                            '#775DD0',
                            '#546E7A',
                            '#26a69a',
                            '#D10CE8',
                        ],
                    },
                },
            },
        };
        this.originalSeries = cloneDeep(this.chartOptions);

        this.taskDashboardService.filters$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters: DashboardFilters) => {
                if (filters.selectedTab !== 'overview') return;

                const newParams = merge(cloneDeep(this.params), filters.params);

                if (isEqual(this.params, newParams)) return;

                this.params = newParams;

                this.getListCities(newParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getListCities(this.params);
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultparams = {
            ...params,
            paginate: false,
        };
        return setParams(defaultparams, {
            sort: {
                total: SortDirection.DESC,
            },
        });
    }

    private getListCities(params?: QueryParams) {
        this.isLoading = true;
        this.taskDashboardService.getListUnitTpes(this.getParams(params)).subscribe({
            next: (response) => {
                const data = orderBy(response.data, ['total'], ['desc']);
                this.resultLength = data.length;
                this.translateService
                    .get(['digital.label', 'static.label', 'units.label'])
                    .subscribe((resp: Record<string, string>) => {
                        let chartOptions = cloneDeep(this.originalSeries);

                        if (data.length) {
                            data.forEach((element: any) => {
                                switch (element.type_element) {
                                    case 'static':
                                        element.type_element = resp['static.label'];
                                        return;
                                    case 'digital':
                                        element.type_element = resp['digital.label'];
                                        return;
                                    default:
                                        return element.type_element;
                                }
                            });
                            chartOptions = set(chartOptions, 'series', [
                                {
                                    name: resp['units.label'],
                                    data: map(data, 'total'),
                                },
                            ]);
                            chartOptions = set(
                                chartOptions,
                                'xaxis.categories',
                                map(data, ({ name, type_element }) => [name, type_element])
                            );
                        }
                        this.chartOptions = cloneDeep(chartOptions);
                        this.isLoading = false;
                    });
            },
        });
    }
}
