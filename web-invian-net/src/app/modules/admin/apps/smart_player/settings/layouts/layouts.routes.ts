import { Route } from '@angular/router';
import { LayoutsDetailsComponent } from '@modules/admin/apps/smart_player/settings/layouts/layouts-details/layouts-details.component';
import { LayoutsListComponent } from '@modules/admin/apps/smart_player/settings/layouts/layouts-list/layouts-list.component';

export default [
    {
        path: '',
        component: LayoutsListComponent,
    },
    {
        path: 'details/:id',
        component: LayoutsDetailsComponent,
    },
    {
        path: 'details',
        component: LayoutsDetailsComponent,
    },
] satisfies Route[];
