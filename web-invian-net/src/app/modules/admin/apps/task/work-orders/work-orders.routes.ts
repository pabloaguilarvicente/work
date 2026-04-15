import { Route } from '@angular/router';
import { WorkOrdersListComponent } from '@modules/admin/apps/task/work-orders/work-orders-list/work-orders-list.component';

export default [
    {
        path: '',
        component: WorkOrdersListComponent,
    },
    {
        path: 'creation',
        loadChildren: () =>
            import('@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.routes'),
    },
    {
        path: 'details/:id',
        loadChildren: () =>
            import('@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.routes'),
    },
] satisfies Route[];
