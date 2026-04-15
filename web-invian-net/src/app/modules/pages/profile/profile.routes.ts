import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { AccountComponent } from '@modules/pages/profile/account/account.component';
import { AppearanceComponent } from '@modules/pages/profile/appearance/appearance.component';
import { ProfileComponent } from '@modules/pages/profile/profile.component';
import { SecurityComponent } from '@modules/pages/profile/security/security.component';

export default [
    {
        path: '',
        component: ProfileComponent,
        children: [
            {
                path: '',
                pathMatch: 'full',
                redirectTo: 'account',
            },
            {
                path: 'account',
                component: AccountComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'appearance',
                component: AppearanceComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'security',
                component: SecurityComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: '**',
                redirectTo: 'account',
            },
        ],
    },
] satisfies Route[];
