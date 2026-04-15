import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { AdvertiserTypesDetailsComponent } from '@modules/admin/cms/advertisers/advertiser-types/advertiser-types-details/advertiser-types-details.component';
import { AdvertiserTypesListComponent } from '@modules/admin/cms/advertisers/advertiser-types/advertiser-types-list/advertiser-types-list.component';

export default [
    {
        path: '',
        component: AdvertiserTypesListComponent,
    },
    {
        path: 'details',
        component: AdvertiserTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: AdvertiserTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
