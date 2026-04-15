import { Route } from '@angular/router';
import { RolesDetailsComponent } from '@modules/admin/settings/users/roles/roles-details/roles-details.component';
import { RolesListComponent } from '@modules/admin/settings/users/roles/roles-list/roles-list.component';

export default [
    {
        path: '',
        component: RolesListComponent,
    },
    {
        path: 'details',
        component: RolesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: RolesDetailsComponent,
    },
] satisfies Route[];
