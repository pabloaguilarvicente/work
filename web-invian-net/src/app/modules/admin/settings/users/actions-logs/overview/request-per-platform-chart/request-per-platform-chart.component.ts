/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, map, orderBy, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-request-per-platform-chart',
    templateUrl: './request-per-platform-chart.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        UpperCasePipe,
        LowerCasePipe,
        NgApexchartsModule,
        FuseAlertComponent,
    ],
})
export class RequestPerPlatformChartComponent implements OnDestroy {
    public resultlength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    private originalSeries: any = {};

    private serviceParams: ServiceParams = {
        route: '',
        params: {},
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private actionsLogService: ActionsLogService,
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
                distributed: true,
                textAnchor: 'middle',
                style: {
                    fontSize: '14px',
                    fontWeight: 'bold',
                },
                enabled: true,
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
                position: 'left',
                inverseOrder: true,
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
                    donut: {
                        size: '44%', // Tamaño del anillo de donut (puedes ajustarlo según tus preferencias)
                        labels: {
                            show: true,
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
        this.actionsLogService.filterChange$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters) => {
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', filters));
                this.getRequestByPlatform();
            },
        });
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params', this.actionsLogService.filters$));
        this.getRequestByPlatform();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            fields: [],
            sort: { total: SortDirection.DESC },
            ...this.serviceParams.params,
        };

        return setParams(defaultParams, params);
    }

    private getRequestByPlatform(params?: QueryParams) {
        this.actionsLogService.getRequestByPlatform(this.getParams(params)).subscribe({
            next: (response) => {
                const data = orderBy(response.data, ['total'], ['asc']);
                this.resultlength = data.length;
                let chartOptions = cloneDeep(this.originalSeries);
                if (data.length) {
                    chartOptions = set(chartOptions, 'series', map(data, 'total'));
                    chartOptions = set(chartOptions, 'labels', map(data, 'platform'));
                }
                this.chartOptions = cloneDeep(chartOptions);
            },
        });
    }
}
