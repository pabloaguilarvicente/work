import { Route } from '@angular/router';
import { StatusComponent } from '@modules/admin/apps/live/status/status.component';

export default [
    {
        path: '',
        component: StatusComponent,
    },
] satisfies Route[];
