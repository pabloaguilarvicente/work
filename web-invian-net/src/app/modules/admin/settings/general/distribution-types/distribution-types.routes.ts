import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { DistributionTypesDetailsComponent } from '@modules/admin/settings/general/distribution-types/distribution-types-details/distribution-types-details.component';
import { DistributionTypesListComponent } from '@modules/admin/settings/general/distribution-types/distribution-types-list/distribution-types-list.component';

export default [
    {
        path: '',
        component: DistributionTypesListComponent,
    },
    {
        path: 'details',
        component: DistributionTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: DistributionTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
