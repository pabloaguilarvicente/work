import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { DetailsComponent } from '@modules/admin/apps/nucleooh/settings/general/closure-reasons/details/details.component';
import { NucleoohGeneralSettingsComponent } from '@modules/admin/apps/nucleooh/settings/general/general.component';

export default [
    {
        path: '',
        component: NucleoohGeneralSettingsComponent,
    },
    {
        path: 'closure-reasons/details',
        component: DetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'closure-reasons/details/:id',
        component: DetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
