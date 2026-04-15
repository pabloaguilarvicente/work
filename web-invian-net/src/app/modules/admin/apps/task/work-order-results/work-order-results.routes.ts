import { Route } from '@angular/router';
import { WorkOrderResultsComponent } from '@modules/admin/apps/task/work-order-results/work-order-wrapper/work-order-results.component';

export default [
    {
        path: '',
        component: WorkOrderResultsComponent,
    },
] satisfies Route[];
