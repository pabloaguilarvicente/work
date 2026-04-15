import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { IncidencesCreationComponent } from '@modules/admin/dashboard/incidences/incidences-creation/incidences-creation.component';
import { IncidencesDetailsComponent } from '@modules/admin/dashboard/incidences/incidences-details/incidences-details.component';
import { IncidencesComponent } from '@modules/admin/dashboard/incidences/incidences.component';

export default [
    {
        path: '',
        component: IncidencesComponent,
    },
    {
        path: 'details',
        component: IncidencesCreationComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: IncidencesDetailsComponent,
    },
] satisfies Route[];
