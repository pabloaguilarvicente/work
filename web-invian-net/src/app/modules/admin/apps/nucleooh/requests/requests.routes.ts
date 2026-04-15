import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { RequestsCreationComponent } from '@modules/admin/apps/nucleooh/requests/requests-creation/requests-creation.component';
import { RequestsEditionComponent } from '@modules/admin/apps/nucleooh/requests/requests-edition/requests-edition.component';
import { RequestsListComponent } from '@modules/admin/apps/nucleooh/requests/requests-list/requests-list.component';

export default [
    {
        path: '',
        component: RequestsListComponent,
    },
    {
        path: 'details',
        canDeactivate: [DeactivateGuard],
        component: RequestsCreationComponent,
    },
    {
        path: 'details/:id',
        canDeactivate: [DeactivateGuard],
        component: RequestsEditionComponent,
    },
] as Route[];
