import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { UnitTypesDetailsComponent } from '@modules/admin/settings/inventory/unit-types/unit-types-details/unit-types-details.component';
import { UnitTypesListComponent } from '@modules/admin/settings/inventory/unit-types/unit-types-list/unit-types-list.component';

export default [
    {
        path: '',
        component: UnitTypesListComponent,
    },
    {
        path: 'details',
        component: UnitTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: UnitTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
