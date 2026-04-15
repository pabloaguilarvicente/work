import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { UsersDetailsComponent } from '@modules/admin/settings/users/users/users-details/users-details.component';
import { UsersListComponent } from '@modules/admin/settings/users/users/users-list/users-list.component';

export default [
    {
        path: '',
        component: UsersListComponent,
    },
    {
        path: 'details',
        component: UsersDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: UsersDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
