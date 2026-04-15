import { Route } from '@angular/router';
import { StatusDetailsComponent } from '@modules/admin/apps/pop/status/status-details/status-details.component';
import { StatusListComponent } from '@modules/admin/apps/pop/status/status-list/status-list.component';

export default [
    {
        path: '',
        component: StatusListComponent,
    },
    {
        path: 'details/:id',
        component: StatusDetailsComponent,
    },
] satisfies Route[];
