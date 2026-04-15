import { Route } from '@angular/router';

import { AdvertiserListComponent } from './advertiser-list/advertiser-list.component';

export default [
    {
        path: '',
        component: AdvertiserListComponent,
    },
] satisfies Route[];
