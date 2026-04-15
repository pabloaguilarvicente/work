import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { OpportunitiesCreationComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-creation/opportunities-creation.component';
import { OpportunitiesEditionComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-edition/opportunities-edition.component';
import { OpportunitiesListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/opportunities-list.component';

export default [
    {
        path: '',
        component: OpportunitiesListComponent,
    },
    {
        path: 'details',
        component: OpportunitiesCreationComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: OpportunitiesEditionComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
