import { Route } from '@angular/router';
import { DashboardGeneralComponent } from '@modules/admin/dashboard/general/general.component';

export default [
    {
        path: '',
        component: DashboardGeneralComponent,
    },
] satisfies Route[];
