import { Component } from '@angular/core';
import { CpuComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/cpu/cpu.component';
import { DiskAvailabilityComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/disk-availability/disk-availability.component';
import { DiskComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/disk/disk.component';
import { PerformanceComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/performance/performance.component';
import { RamComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/ram/ram.component';
import { TargetAnalyticComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/charts/target-analytic/target-analytic.component';

@Component({
    selector: 'health-unit-charts',
    templateUrl: './charts.component.html',
    styleUrls: ['./charts.component.scss'],
    imports: [
        PerformanceComponent,
        TargetAnalyticComponent,
        CpuComponent,
        RamComponent,
        DiskComponent,
        DiskAvailabilityComponent,
    ],
})
export class ChartsComponent {}
