import { Route } from '@angular/router';
import { ActionsListComponent } from '@modules/admin/settings/rules/actions/actions-list/actions-list.component';

export default [
    {
        path: '',
        component: ActionsListComponent,
    },
] satisfies Route[];
