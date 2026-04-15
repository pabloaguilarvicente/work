import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { CostsCreationComponent } from '@modules/admin/settings/general/costs/costs-creation/costs-creation.component';
import { CostsEditionComponent } from '@modules/admin/settings/general/costs/costs-edition/costs-edition.component';
import { CostsListComponent } from '@modules/admin/settings/general/costs/costs-list/costs-list.component';

export default [
    {
        path: '',
        component: CostsListComponent,
    },
    {
        path: 'details',
        component: CostsCreationComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: CostsEditionComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
