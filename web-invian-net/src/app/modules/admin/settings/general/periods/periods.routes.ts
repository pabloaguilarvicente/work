import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { PeriodsDetailsComponent } from '@modules/admin/settings/general/periods/periods-details/periods-details.component';
import { PeriodsListComponent } from '@modules/admin/settings/general/periods/periods-list/periods-list.component';

export default [
    {
        path: '',
        component: PeriodsListComponent,
    },
    {
        path: 'details',
        component: PeriodsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: PeriodsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
