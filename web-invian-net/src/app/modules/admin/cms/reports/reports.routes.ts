import { Route } from '@angular/router';
import { ReportsListComponent } from '@modules/admin/cms/reports/reports-list/reports-list.component';

export default [
    {
        path: '',
        component: ReportsListComponent,
    },
] satisfies Route[];
