import { Route } from '@angular/router';
import { ConditionsListComponent } from '@modules/admin/settings/rules/conditions/conditions-list/conditions-list.component';

export default [
    {
        path: '',
        component: ConditionsListComponent,
    },
] satisfies Route[];
