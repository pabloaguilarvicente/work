import { Route } from '@angular/router';
import { PopSettingsGeneralComponent } from '@modules/admin/apps/pop/settings/general/general.component';
import { ItemsDetailsComponent } from '@modules/admin/apps/pop/settings/general/items/details/details.component';

export default [
    {
        path: '',
        component: PopSettingsGeneralComponent,
    },
    {
        path: 'items/details/:id',
        component: ItemsDetailsComponent,
    },
    {
        path: 'items/details',
        component: ItemsDetailsComponent,
    },
] satisfies Route[];
