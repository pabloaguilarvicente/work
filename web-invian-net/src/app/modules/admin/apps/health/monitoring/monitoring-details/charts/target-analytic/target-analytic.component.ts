/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'health-units-details-charts-target-analytic',
    templateUrl: './target-analytic.component.html',
    styleUrls: ['./target-analytic.component.scss'],
    imports: [NgClass, UpperCasePipe, MatIconModule, TranslateModule],
})
export class TargetAnalyticComponent implements OnDestroy {
    private isLoading = false;

    public targetData?: any;
    private defaultTargetData?: any;

    private unitDevice?: any;
    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(private healthUnitsService: HealthUnitsService) {
        this.targetData = {
            total: 0,
            ready: false,
            cpu: {
                total: 0,
                positive: undefined,
                top: 0,
                bottom: 0,
            },
            ram: {
                total: 0,
                positive: undefined,
                top: 0,
                bottom: 0,
            },
            disk: {
                total: 0,
                positive: undefined,
                top: 0,
                bottom: 0,
            },
        };
        this.defaultTargetData = cloneDeep(this.targetData);

        this.healthUnitsService.onSetUnitDevice.pipe(takeUntil(this.onDestroy)).subscribe((unitDevice) => {
            if (unitDevice) {
                this.unitDevice = unitDevice;
            }
        });
        this.healthUnitsService.onTargetPerformanceData.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            this.isLoading = true;
            if (data) {
                this.setMonitoredValues(data);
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

    private setMonitoredValues(series: any) {
        this.targetData = cloneDeep(this.defaultTargetData);
        const values = cloneDeep(this.defaultTargetData);

        //CPU
        values.total = series[0].data.length;
        series[0].data.forEach((element: any) => {
            if (this.unitDevice.options.target_limit_cpu_perc > parseInt(element.y)) {
                values.cpu.top += 1;
            } else {
                values.cpu.bottom += 1;
            }
        });

        //RAM
        series[1].data.forEach((element: any) => {
            if (this.unitDevice.options.target_limit_ram_perc > parseInt(element.y)) {
                values.ram.top += 1;
            } else {
                values.ram.bottom += 1;
            }
        });

        //DISK
        series[2].data.forEach((element: any) => {
            if (this.unitDevice.options.target_limit_disk_perc > parseInt(element.y)) {
                values.disk.top += 1;
            } else {
                values.disk.bottom += 1;
            }
        });

        if (values.cpu.top > values.cpu.bottom) {
            values.cpu.positive = true;
            values.cpu.total = this.getPercentajeValues(values.total, values.cpu.top);
        } else {
            values.cpu.positive = false;
            values.cpu.total = this.getPercentajeValues(values.total, values.cpu.bottom);
        }

        if (values.ram.top > values.ram.bottom) {
            values.ram.positive = true;
            values.ram.total = this.getPercentajeValues(values.total, values.ram.top);
        } else {
            values.ram.positive = false;
            values.ram.total = this.getPercentajeValues(values.total, values.ram.bottom);
        }

        if (values.disk.top > values.disk.bottom) {
            values.disk.positive = true;
            values.disk.total = this.getPercentajeValues(values.total, values.disk.top);
        } else {
            values.disk.positive = false;
            values.disk.total = this.getPercentajeValues(values.total, values.disk.bottom);
        }

        this.animateNumber(values.cpu.total, 'targetNumberCPU');
        this.animateNumber(values.ram.total, 'targetNumberRAM');
        this.animateNumber(values.disk.total, 'targetNumberDisk');

        this.targetData = cloneDeep(values);
        const interval = setInterval(() => {
            clearInterval(interval);
            this.targetData.ready = true;
        }, 10);
    }

    private animateNumber(value: number, elementId: string) {
        if (value) {
            let currentNumber = 0;
            let targetElement = document.getElementById(elementId) as any;
            if (targetElement) {
                targetElement = set(targetElement, 'textContent', `${value}` + '%');
                const interval = setInterval(() => {
                    targetElement.textContent = `${currentNumber}` + '%';
                    currentNumber++;
                    if (currentNumber > value) {
                        targetElement.textContent = `${value}` + '%';
                        clearInterval(interval);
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
