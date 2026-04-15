import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { UnitListComponent } from '@modules/admin/settings/inventory/units/unit-list/unit-list.component';
import { UnitsCreationComponent } from '@modules/admin/settings/inventory/units/units-creation/units-creation.component';
import { UnitsEditionComponent } from '@modules/admin/settings/inventory/units/units-edition/units-edition.component';

export default [
    {
        path: '',
        component: UnitListComponent,
    },
    {
        path: 'details',
        component: UnitsCreationComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: UnitsEditionComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
