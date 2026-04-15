import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { DiagnosticsDetailsComponent } from '@modules/admin/settings/general/diagnostics/diagnostics-details/diagnostics-details.component';
import { DiagnosticsListComponent } from '@modules/admin/settings/general/diagnostics/diagnostics-list/diagnostics-list.component';

export default [
    {
        path: '',
        component: DiagnosticsListComponent,
    },
    {
        path: 'details',
        component: DiagnosticsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: DiagnosticsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
