import { Route } from '@angular/router';
import { CampaignsEditionComponent } from '@modules/nucleooh/campaigns/campaigns-edition/campaigns-edition.component';
import { CampaignsListComponent } from '@modules/nucleooh/campaigns/campaigns-list/campaigns-list.component';

export default [
    {
        path: '',
        component: CampaignsListComponent,
    },
    {
        path: 'details/:id',
        component: CampaignsEditionComponent,
    },
] satisfies Route[];
