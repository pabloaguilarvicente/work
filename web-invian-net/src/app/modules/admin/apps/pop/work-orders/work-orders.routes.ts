import { Route } from '@angular/router';
import { PopWorkOrdersListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-list/work-orders-list.component';

export default [
    {
        path: '',
        component: PopWorkOrdersListComponent,
    },
    {
        path: 'creation',
        loadChildren: () => import('@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-routes'),
    },
    {
        path: 'details/:id',
        loadComponent: () =>
            import('@modules/admin/apps/pop/work-orders/work-orders-details/work-orders-details.component').then(
                (m) => m.PopWorkOrdersDetailsComponent
            ),
    },
    {
        path: 'grouped/:id',
        loadComponent: () =>
            import('@modules/admin/apps/pop/work-orders/work-orders-grouped/work-orders-grouped.component').then(
                (m) => m.PopWorkOrdersGroupedComponent
            ),
    },
] satisfies Route[];
