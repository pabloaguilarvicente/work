/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import {
    differenceInDays,
    differenceInHours,
    differenceInWeeks,
    differenceInYears,
    format,
    isDate,
    parseISO,
} from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'health-units-details-charts-performance',
    templateUrl: './performance.component.html',
    imports: [UpperCasePipe, TranslateModule, NgApexchartsModule],
})
export class PerformanceComponent implements OnDestroy {
    private loading = true;

    public chartOptions: any = {};

    public unitDevice?: any;
    private onDestroy = new Subject<void>();

    private originalSeries: any = [
        {
            data: [],
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private healthUnitsService: HealthUnitsService,
        private themeService: ThemeService
    ) {
        this.chartOptions = {
            series: [
                {
                    name: 'CPU',
                    color: '#CEA500',
                    data: [],
                },
                {
                    name: 'RAM',
                    color: '#3366CC',
                    data: [],
                },
                {
                    name: 'Disk',
                    color: '#9900CC',
                    data: [],
                },
            ],
            chart: {
                type: 'area',
                height: 280,
                toolbar: {
                    show: false,
                },
                zoom: {
                    enabled: false,
                },
            },
            fill: {
                type: 'gradient',
            },
            dataLabels: {
                enabled: false,
            },
            legend: {
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
                show: true,
            },
            stroke: {
                curve: 'straight',
            },
            grid: {
                show: true,
            },
            markers: {
                size: 0,
                hover: {
                    size: 4,
                },
                strokeColors: ['#ffffff00'],
                strokeWidth: 0,
            },
            yaxis: {
                tooltip: { enabled: false },
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                        fontSize: '12px',
                    },
                },
            },
            xaxis: {
                type: 'datetime',
                axisTicks: {
                    show: false,
                },
                crosshairs: {
                    show: false,
                },
                categories: [],
                tooltip: { enabled: false },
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
                followCursor: false,
                fillSeriesColor: false,
                y: {
                    formatter: function (value: any) {
                        return value + '%';
                    },
                },
                x: {
                    format: 'MMM d, yyyy HH:mm:ss',
                    show: true,
                },
                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };
        this.originalSeries = cloneDeep(this.chartOptions);
        this.healthUnitsService.onSetUnitDevice.pipe(takeUntil(this.onDestroy)).subscribe((unitDevice) => {
            this.loading = true;
            if (unitDevice) {
                this.unitDevice = unitDevice;
                this.getPerformanceByDevice(unitDevice.device.id, {
                    ranges: {
                        start: `${format(new Date(), DateFormat.DATE_01) + DateFormat.START_HOUR}`,
                        end: `${format(new Date(), DateFormat.DATE_01) + DateFormat.END_HOUR}`,
                    },
                    time: 'minute',
                });
            }
        });

        this.healthUnitsService.onFilterDates.pipe(takeUntil(this.onDestroy)).subscribe((dates) => {
            if (this.unitDevice) {
                let time = 'year';

                const { start, end } = dates;
                const diffInHours = differenceInHours(end, start);
                const diffInDays = differenceInDays(end, start);
                const diffInWeeks = differenceInWeeks(end, start);
                const diffYears = differenceInYears(end, start);

                if (diffInHours < 24 && diffInHours > 1) {
                    time = 'minutes';
                } else if (diffInDays < 1) {
                    time = 'hours';
                } else if (diffInWeeks < 1) {
                    time = 'days';
                } else if (diffYears < 1) {
                    time = 'weeks';
                }
                this.getPerformanceByDevice(this.unitDevice.device.id, {
                    ranges: {
                        start: `${format(start, 'yyyy-MM-dd') + DateFormat.START_HOUR}`,
                        end: `${format(end, 'yyyy-MM-dd') + DateFormat.END_HOUR}`,
                    },
                    time: time,
                });
            }
        });

        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe((isDarkTheme) => {
            if (isDarkTheme) {
                this.chartOptions = cloneDeep(this.onThemeChange('dark', this.chartOptions));
            } else {
                this.chartOptions = cloneDeep(this.onThemeChange('light', this.chartOptions));
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private Hooks methods
    // -----------------------------------------------------------------------------------------------------

    private getPerformanceByDevice(id: number, params?: any): void {
        this.loading = true;
        this.healthUnitsService.getViiaHealthPerformance(id, params).subscribe((resp: any) => {
            this.setPerformanceData(resp.data);
            this.loading = false;
        });
    }

    private setPerformanceData(performanceList: any): void {
        const series = cloneDeep(this.originalSeries.series);
        let options = cloneDeep(this.originalSeries);

        if (performanceList.length) {
            performanceList.sort((a: any, b: any) => {
                const dateA = parseISO(a.captured_at);
                const dateB = parseISO(b.captured_at);
                if (isDate(dateA) && isDate(dateB)) {
                    return dateA.getTime() - dateB.getTime();
                }
                return 0;
            });

            const categories: string[] = [];

            performanceList.forEach((element: any) => {
                //  CPU
                const cpuValue = element?.cpu ?? 0;
                series[0].data.push({
                    x: new Date(element.captured_at).toISOString(),
                    y: this.getPercentajeValues(this.unitDevice?.details?.cpu, cpuValue),
                });
                //  RAM
                const ramValue = element?.ram ?? 0;
                series[1].data.push({
                    x: new Date(element.captured_at).toISOString(),
                    y: this.getPercentajeValues(this.unitDevice?.details?.ram, ramValue),
                });
                // DISK
                const diskValue = element?.hdd_os ?? 0;
                series[2].data.push({
                    x: new Date(element.captured_at).toISOString(),
                    y: this.getPercentajeValues(this.unitDevice?.details?.disks?.C, diskValue),
                });
            });

            options = cloneDeep(set(options, 'xaxis.categories', categories));
            options = cloneDeep(set(options, 'series', series));
        }

        this.healthUnitsService.setTargetPerformanceData(series);

        this.chartOptions = cloneDeep(options);
    }

    private getPercentajeValues(total: number, value: number): any {
        if (total === undefined || !total || total === 0 || value === undefined || !value || value === 0) {
            return 0;
        } else {
            return ((value / total) * 100).toFixed(0);
        }
    }

    private onThemeChange(theme: 'dark' | 'light', chartOptions: Partial<ChartOptions>): Partial<ChartOptions> {
        chartOptions = cloneDeep(set(chartOptions, 'theme.mode', theme));
        chartOptions = cloneDeep(set(chartOptions, 'theme.palette', 'palette1'));
        return chartOptions;
    }
}
