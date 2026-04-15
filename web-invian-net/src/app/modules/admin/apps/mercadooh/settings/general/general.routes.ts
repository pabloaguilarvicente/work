import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { GeneralSettingsMercadoohComponent } from '@modules/admin/apps/mercadooh/settings/general/general.component';

export default [
    {
        path: '',
        component: GeneralSettingsMercadoohComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
