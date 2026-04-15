import { Route } from '@angular/router';
import { SettingsDetailsComponent } from '@modules/admin/apps/screen/settings/settings/settings-details/settings-details.component';
import { SettingsListComponent } from '@modules/admin/apps/screen/settings/settings/settings-list/settings-list.component';

export default [
    {
        path: '',
        component: SettingsListComponent,
    },
    {
        path: 'details',
        component: SettingsDetailsComponent,
    },
    {
        path: 'details/:id',
        component: SettingsDetailsComponent,
    },
] satisfies Route[];
