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
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, map, merge, orderBy, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-work-order-distribution',
    templateUrl: './work-order-distribution.component.html',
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
export class WorkOrderDistributionComponent implements OnInit, OnDestroy {
    public resultLength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    private originalSeries: any = {};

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
        private themeService: ThemeService
    ) {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'donut',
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
            dataLabels: {
                enabled: true,
                offsetY: -20,
                style: {
                    fontSize: '12px',
                },
            },
            legend: {
                horizontalAlign: 'center',
                position: 'bottom',
                formatter: function (seriesName: string, opts: any) {
                    const seriesIndex = opts.seriesIndex;
                    const count = opts.w.globals.series[seriesIndex];
                    return `${seriesName} (${count})`;
                },
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
                show: true,
            },
            stroke: {
                width: 0,
            },
            markers: {
                size: [0, 4],
                hover: {
                    size: 4,
                },
                strokeColors: ['#ffffff00'],
                strokeWidth: 0,
            },
            grid: {
                show: false,
            },
            yaxis: {
                show: false,
                tooltip: { enabled: false },
                labels: {
                    show: false,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                        fontSize: '12px',
                    },
                },
            },
            xaxis: {
                categories: [],
                tooltip: { enabled: false },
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
                    show: false,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    datetimeFormatter: {
                        year: 'yyyy',
                        month: 'MMM yy',
                        day: 'dd MMM',
                        hour: 'HH:mm',
                    },
                },
            },
            title: {
                align: 'left',
            },
            subtitle: {
                align: 'left',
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

                x: {
                    format: 'MMM d, yyyy HH:mm:ss',
                    show: false,
                },
                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
            plotOptions: {
                pie: {
                    startAngle: 180,
                    endAngle: 540,
                    dataLabels: {
                        offset: -15,
                        minAngleToShowLabel: 10,
                    },
                    donut: {
                        size: '44%',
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

                this.getListTopWorkOrders(newParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getListTopWorkOrders(this.params);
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
        };
        return setParams(defaultparams, {
            sort: {
                total: SortDirection.DESC,
            },
        });
    }

    private getListTopWorkOrders(params?: QueryParams) {
        this.taskDashboardService.getListTopWorkOrders(this.getParams(params)).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                const data = orderBy(response.data, ['total'], ['desc']);
                let chartOptions = cloneDeep(this.originalSeries);
                if (data.length) {
                    chartOptions = set(chartOptions, 'series', map(data, 'total'));
                    chartOptions = set(chartOptions, 'labels', map(data, 'name'));
                    this.resultLength = data.length;
                }
                this.chartOptions = cloneDeep(chartOptions);
            },
        });
    }
}
