import { Route } from '@angular/router';
import { RoutesDetailsComponent } from '@modules/admin/settings/general/routes/routes-details/routes-details.component';
import { RoutesListComponent } from '@modules/admin/settings/general/routes/routes-list/routes-list.component';

export default [
    {
        path: '',
        component: RoutesListComponent,
    },
    {
        path: 'details',
        component: RoutesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: RoutesDetailsComponent,
    },
] satisfies Route[];
