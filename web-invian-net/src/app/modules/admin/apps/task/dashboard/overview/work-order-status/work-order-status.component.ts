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
import { QueryParams } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, map, merge, orderBy, set, sumBy } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-work-order-status',
    templateUrl: './work-order-status.component.html',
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
export class WorkOrderStatusComponent implements OnInit, OnDestroy {
    public resultLength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    private originalSeries: any = {};

    params: QueryParams = {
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
        private translateService: TranslateService,
        private themeService: ThemeService
    ) {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'pie',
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
            colors: ['#E2445C', '#00C875', '#579BFC'],
            dataLabels: {
                enabled: true,
                distributed: true,

                style: {
                    fontSize: '14px',
                    fontWeight: 'bold',
                },
                dropShadow: {
                    enabled: false,
                    top: 1,
                    left: 1,
                    blur: 1,
                    color: '#000',
                    opacity: 0.45,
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
                        labels: {
                            show: false,
                            name: {
                                show: true,
                                offsetY: -5,
                            },
                            value: {
                                show: true,
                                offsetY: 10,
                                color: 'var(--fuse-text-secondary)',
                                formatter: function (val: any) {
                                    return val;
                                },
                            },
                            total: {
                                show: true,
                                label: 'TOTAL',
                                fontSize: '22px',
                                fontFamily: 'Helvetica, Arial, sans-serif',
                                fontWeight: 600,
                                color: 'var(--fuse-text-secondary)',
                                formatter: function (w: any) {
                                    return w.globals.seriesTotals.reduce((a: any, b: any) => {
                                        return a + b;
                                    }, 0);
                                },
                            },
                        },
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

                this.getWorkOrdersStatus(newParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getWorkOrdersStatus(this.params);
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
            paginate: false,
            ...params,
        };
        return setParams(defaultparams);
    }

    private getWorkOrdersStatus(params?: QueryParams) {
        this.taskDashboardService.getListStatus(this.getParams(params)).subscribe({
            next: (response) => {
                const data = orderBy(response.data, ['total'], ['desc']);
                this.translateService
                    .get(['pending.label', 'finalized.label', 'cancelled.label'])
                    .subscribe((resp: Record<string, string>) => {
                        let chartOptions = cloneDeep(this.originalSeries);
                        chartOptions = set(chartOptions, 'colors', this.obtainColors(map(data, 'status')));
                        this.resultLength = 0;
                        if (data.length) {
                            this.resultLength = sumBy(data, 'total');
                            data.forEach((element: any) => {
                                switch (element.status) {
                                    case 'pending':
                                        element.status = resp['pending.label'];
                                        return;
                                    case 'canceled':
                                        element.status = resp['cancelled.label'];
                                        return;
                                    case 'finalized':
                                        element.status = resp['finalized.label'];
                                        return;
                                    default:
                                        return element.status;
                                }
                            });
                            chartOptions = set(chartOptions, 'series', map(data, 'total'));
                            chartOptions = set(chartOptions, 'labels', map(data, 'status'));
                        }
                        this.chartOptions = cloneDeep(chartOptions);
                    });
            },
        });
    }

    private obtainColors(status: string[]): string[] {
        const colores: string[] = [];
        const colors = [
            { status: 'pending', color: '#E2445C' },
            { status: 'canceled', color: '#579BFC' },
            { status: 'finalized', color: '#00C875' },
        ];
        status.forEach((s) => {
            const colorAsignado = colors.find((item) => item.status === s);
            if (colorAsignado) {
                colores.push(colorAsignado.color);
            }
        });

        return colores;
    }
}
