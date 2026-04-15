import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { BasicInformationComponent } from '@modules/pages/organization/basic-information/basic-information.component';
import { BrandingComponent } from '@modules/pages/organization/branding/branding.component';
import { IntegrationsComponent } from '@modules/pages/organization/integrations/integrations.component';
import { NotificationsComponent } from '@modules/pages/organization/notifications/notifications.component';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { SettingsComponent } from '@modules/pages/organization/settings/settings.component';

export default [
    {
        path: '',
        component: OrganizationComponent,
        children: [
            {
                path: '',
                pathMatch: 'full',
                redirectTo: 'basic-information',
            },
            {
                path: 'basic-information',
                component: BasicInformationComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'branding',
                component: BrandingComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'settings',
                component: SettingsComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'notifications',
                component: NotificationsComponent,
                canDeactivate: [DeactivateGuard],
            },
            {
                path: 'integrations',
                component: IntegrationsComponent,
            },
            {
                path: '**',
                redirectTo: 'basic-information',
            },
        ],
    },
] satisfies Route[];
