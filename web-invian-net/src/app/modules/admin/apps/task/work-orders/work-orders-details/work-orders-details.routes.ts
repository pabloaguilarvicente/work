import { Route } from '@angular/router';
import { WODetailsComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details-wrapper/work-orders-details.component';

export default [
    {
        path: '',
        component: WODetailsComponent,
    },
] satisfies Route[];
