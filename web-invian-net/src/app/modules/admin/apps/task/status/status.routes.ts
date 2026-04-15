import { Route } from '@angular/router';
import { StatusComponent } from '@modules/admin/apps/task/status/status.component';

export default [
    {
        path: '',
        component: StatusComponent,
    },
] satisfies Route[];
