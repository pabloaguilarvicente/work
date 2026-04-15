import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { RestrictionsDetailsComponent } from '@modules/admin/settings/inventory/restrictions/restrictions-details/restrictions-details.component';
import { RestrictionsListComponent } from '@modules/admin/settings/inventory/restrictions/restrictions-list/restrictions-list.component';

export default [
    {
        path: '',
        component: RestrictionsListComponent,
    },
    {
        path: 'details',
        component: RestrictionsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: RestrictionsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
