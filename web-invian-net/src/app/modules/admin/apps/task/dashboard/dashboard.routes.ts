import { Route } from '@angular/router';
import { DashboardComponent } from '@modules/admin/apps/task/dashboard/dashboard.component';

export default [
    {
        path: '',
        component: DashboardComponent,
    },
] satisfies Route[];
