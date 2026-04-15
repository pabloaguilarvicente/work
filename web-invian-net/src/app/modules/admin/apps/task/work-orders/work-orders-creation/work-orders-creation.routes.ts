import { Route } from '@angular/router';
import { WOCreationComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation-wrapper/work-orders-creation.component';

export default [
    {
        path: '',
        component: WOCreationComponent,
    },
] satisfies Route[];
