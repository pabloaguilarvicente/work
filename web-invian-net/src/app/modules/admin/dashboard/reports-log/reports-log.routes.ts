import { Route } from '@angular/router';
import { ReportsLogListComponent } from '@modules/admin/dashboard/reports-log/reports-log-list/reports-log-list.component';

export default [
    {
        path: '',
        component: ReportsLogListComponent,
    },
] satisfies Route[];
