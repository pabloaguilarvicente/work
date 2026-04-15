import { Route } from '@angular/router';
import { MonitoringDetailsComponent } from '@modules/admin/apps/health/monitoring/monitoring-details/monitoring-details.component';
import { MonitoringListComponent } from '@modules/admin/apps/health/monitoring/monitoring-list/monitoring-list.component';

export default [
    {
        path: '',
        component: MonitoringListComponent,
    },
    {
        path: 'details/:id',
        component: MonitoringDetailsComponent,
    },
] satisfies Route[];
