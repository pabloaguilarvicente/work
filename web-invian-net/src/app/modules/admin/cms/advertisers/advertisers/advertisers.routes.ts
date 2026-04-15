import { Route } from '@angular/router';
import { AdvertisersDetailsComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers-details.component';
import { AdvertisersListComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-list/advertisers-list.component';

export default [
    {
        path: '',
        component: AdvertisersListComponent,
    },
    {
        path: 'advertisers-details',
        component: AdvertisersDetailsComponent,
    },
    {
        path: 'advertisers-details/:id',
        component: AdvertisersDetailsComponent,
    },
    {
        path: 'agencies-details',
        component: AdvertisersDetailsComponent,
    },
    {
        path: 'agencies-details/:id',
        component: AdvertisersDetailsComponent,
    },
] satisfies Route[];
