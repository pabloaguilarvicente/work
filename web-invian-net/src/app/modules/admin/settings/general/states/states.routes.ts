import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { StatesDetailsComponent } from '@modules/admin/settings/general/states/states-details/states-details.component';
import { StatesListComponent } from '@modules/admin/settings/general/states/states-list/states-list.component';

export default [
    {
        path: '',
        component: StatesListComponent,
    },
    {
        path: 'details',
        component: StatesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: StatesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
