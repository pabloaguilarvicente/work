/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'health-units-details-charts-disk-availability',
    templateUrl: './disk-availability.component.html',
    styleUrls: ['./disk-availability.component.scss'],
    imports: [NgClass, LowerCasePipe, MatIconModule, TranslateModule],
})
export class DiskAvailabilityComponent implements OnDestroy {
    public unitDevice?: any;
    public isWaiting = true;
    private chartOptions: any = {};
    private originalSeries: any = {};
    public monitoredValues = {
        value: 0,
        isAboveTarget: false,
    };
    private onDestroy = new Subject<void>();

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
                    name: 'disk',
                    color: '#9900cc',
                    data: [0, 0, 0, 0, 0, 0, 0],
                },
            ],
            chart: {
                type: 'line',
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
                height: 150,
                toolbar: {
                    show: false,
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
                show: false,
            },
            stroke: {
                width: 4,
            },
            markers: {
                size: [4, 4],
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
                max: 100,
                min: 0,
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
                show: false,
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
                        return value + '%';
                    },
                    show: false,
                },

                x: {
                    format: 'MMM d, yyyy HH:mm:ss',
                    show: false,
                },
                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };
        this.originalSeries = cloneDeep(this.chartOptions);

        this.healthUnitsService.onSetUnitDevice.pipe(takeUntil(this.onDestroy)).subscribe((unitDevice) => {
            if (unitDevice) {
                this.unitDevice = unitDevice;
            }
        });

        this.healthUnitsService.onSetWsInfoDevice.pipe(takeUntil(this.onDestroy)).subscribe((socketUnitDevice) => {
            if (this.unitDevice && socketUnitDevice) {
                this.setMonitoredValues(socketUnitDevice);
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
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setMonitoredValues(socketUnitDevice: any): void {
        const newValue = this.getPercentajeValues(this.unitDevice?.details?.disks.C, socketUnitDevice.disk.C);
        const previusValue = this.monitoredValues.value;
        this.monitoredValues.value = newValue;
        this.monitoredValues.isAboveTarget =
            this.monitoredValues.value > this.unitDevice.options.target_limit_disk_perc;
        if (newValue !== previusValue) {
            this.isWaiting = true;
            this.refreshNumber('targetNumberDiskAvailability');
            this.animateNumber(this.monitoredValues.value, 'targetNumberDiskAvailability');
        }
        this.isWaiting = false;
    }

    private refreshNumber(elementId: string) {
        let targetElement = document.getElementById(elementId) as any;
        targetElement = set(targetElement, 'textContent', `${0}` + '%');
        targetElement?.classList.remove('animate-number');
    }

    private animateNumber(value: number, elementId: string) {
        if (value) {
            let currentNumber = 0;
            let targetElement = document.getElementById(elementId) as any;
            if (targetElement) {
                targetElement = set(targetElement, 'textContent', `${value}` + '%');
                targetElement?.classList.remove('animate-number');
                const interval = setInterval(() => {
                    targetElement.textContent = `${currentNumber}` + '%';
                    currentNumber++;
                    if (currentNumber > value) {
                        targetElement.textContent = `${value}` + '%';
                        clearInterval(interval);
                        this.isWaiting = false;
                    }
                }, 10);
            }
        }
    }

    private getPercentajeValues(total: number, value: number): any {
        if (total === undefined || !total || total === 0 || value === undefined || !value || value === 0) {
            return 0;
        } else {
            return ((value / total) * 100).toFixed(0);
        }
    }
}
