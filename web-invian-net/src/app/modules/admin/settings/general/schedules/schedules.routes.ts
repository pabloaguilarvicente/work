import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { SchedulesDetailsComponent } from '@modules/admin/settings/general/schedules/schedules-details/schedules-details.component';
import { SchedulesListComponent } from '@modules/admin/settings/general/schedules/schedules-list/schedules-list.component';

export default [
    {
        path: '',
        component: SchedulesListComponent,
    },
    {
        path: 'details',
        component: SchedulesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: SchedulesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
