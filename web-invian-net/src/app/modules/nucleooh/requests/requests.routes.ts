import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { RequestsCreationComponent } from '@modules/nucleooh/requests/requests-creation/requests-creation.component';
import { RequestsEditionComponent } from '@modules/nucleooh/requests/requests-edition/requests-edition.component';
import { RequestsListComponent } from '@modules/nucleooh/requests/requests-list/requests-list.component';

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
] satisfies Route[];
