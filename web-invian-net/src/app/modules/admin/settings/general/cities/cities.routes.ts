import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { CitiesDetailsComponent } from '@modules/admin/settings/general/cities/cities-details/cities-details.component';
import { CitiesListComponent } from '@modules/admin/settings/general/cities/cities-list/cities-list.component';

export default [
    {
        path: '',
        component: CitiesListComponent,
    },
    {
        path: 'details',
        component: CitiesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: CitiesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
