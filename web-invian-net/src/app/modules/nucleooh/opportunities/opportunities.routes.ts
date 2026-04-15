import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { OpportunitiesCreationComponent } from '@modules/nucleooh/opportunities/opportunities-creation/opportunities-creation.component';
import { OpportunitiesEditionComponent } from '@modules/nucleooh/opportunities/opportunities-edition/opportunities-edition.component';
import { OpportunitiesListComponent } from '@modules/nucleooh/opportunities/opportunities-list/opportunities-list.component';

export default [
    {
        path: '',
        component: OpportunitiesListComponent,
    },
    {
        path: 'details',
        canDeactivate: [DeactivateGuard],
        component: OpportunitiesCreationComponent,
    },
    {
        path: 'details/:id',
        canDeactivate: [DeactivateGuard],
        component: OpportunitiesEditionComponent,
    },
] satisfies Route[];
