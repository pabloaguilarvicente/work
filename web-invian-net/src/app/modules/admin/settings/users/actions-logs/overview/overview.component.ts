import { Component } from '@angular/core';
import { RequestPerDayChartComponent } from '@modules/admin/settings/users/actions-logs/overview/request-per-day-chart/request-per-day-chart.component';
import { RequestPerPlatformChartComponent } from '@modules/admin/settings/users/actions-logs/overview/request-per-platform-chart/request-per-platform-chart.component';
import { RequestPerUserChartComponent } from '@modules/admin/settings/users/actions-logs/overview/request-per-user-chart/request-per-user-chart.component';

@Component({
    selector: 'action-logs-overview',
    templateUrl: './overview.component.html',
    imports: [RequestPerPlatformChartComponent, RequestPerDayChartComponent, RequestPerUserChartComponent],
})
export class OverviewComponent {}
