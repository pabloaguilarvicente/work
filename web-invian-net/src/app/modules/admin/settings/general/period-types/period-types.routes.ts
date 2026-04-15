import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { PeriodTypesDetailsComponent } from '@modules/admin/settings/general/period-types/period-types-details/period-types-details.component';
import { PeriodTypesListComponent } from '@modules/admin/settings/general/period-types/period-types-list/period-types-list.component';

export default [
    {
        path: '',
        component: PeriodTypesListComponent,
    },
    {
        path: 'details',
        component: PeriodTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: PeriodTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
