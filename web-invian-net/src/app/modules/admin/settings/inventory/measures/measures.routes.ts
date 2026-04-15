import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { MeasuresDetailsComponent } from '@modules/admin/settings/inventory/measures/measures-details/measures-details.component';
import { MeasuresListComponent } from '@modules/admin/settings/inventory/measures/measures-list/measures-list.component';

export default [
    {
        path: '',
        component: MeasuresListComponent,
    },
    {
        path: 'details',
        component: MeasuresDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: MeasuresDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
