import { Route } from '@angular/router';
import { DashboardComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/dashboard.component';

export default [
    {
        path: '',
        component: DashboardComponent,
    },
] satisfies Route[];
