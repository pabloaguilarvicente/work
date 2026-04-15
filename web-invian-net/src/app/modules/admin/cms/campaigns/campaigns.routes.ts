import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { CampaignsCreationComponent } from '@modules/admin/cms/campaigns/campaigns-creation/campaigns-creation.component';
import { CampaignsEditionComponent } from '@modules/admin/cms/campaigns/campaigns-edition/campaigns-edition.component';
import { CampaignsImportComponent } from '@modules/admin/cms/campaigns/campaigns-import/campaigns-import.component';
import { CampaignsListComponent } from '@modules/admin/cms/campaigns/campaigns-list/campaigns-list.component';

export default [
    {
        path: '',
        component: CampaignsListComponent,
    },
    {
        path: 'details/:id',
        canDeactivate: [DeactivateGuard],
        component: CampaignsEditionComponent,
    },
    {
        path: 'details',
        canDeactivate: [DeactivateGuard],
        component: CampaignsCreationComponent,
    },
    {
        path: 'import',
        canDeactivate: [DeactivateGuard],
        component: CampaignsImportComponent,
    },
    {
        path: 'division/:id',
        canDeactivate: [DeactivateGuard],
        loadComponent: () =>
            import('@modules/admin/cms/campaigns/campaign-division/campaign-division.component').then(
                (m) => m.CampaignDivisionComponent
            ),
    },
] satisfies Route[];
