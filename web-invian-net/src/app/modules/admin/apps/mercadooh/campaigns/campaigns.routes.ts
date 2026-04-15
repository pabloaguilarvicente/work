import { Route } from '@angular/router';

import { CampaignsDetailsComponent } from './campaigns-details/campaigns-details.component';
import { CampaignsListComponent } from './campaigns-list/campaigns-list.component';

export default [
    {
        path: '',
        component: CampaignsListComponent,
    },
    {
        path: 'details/:id',
        component: CampaignsDetailsComponent,
    },
] satisfies Route[];
