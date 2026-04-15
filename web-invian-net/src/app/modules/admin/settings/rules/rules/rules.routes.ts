import { Route } from '@angular/router';
import { RulesDetailsComponent } from '@modules/admin/settings/rules/rules/rules-details/rules-details.component';
import { RulesListComponent } from '@modules/admin/settings/rules/rules/rules-list/rules-list.component';

export default [
    {
        path: '',
        component: RulesListComponent,
    },
    {
        path: 'details',
        component: RulesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: RulesDetailsComponent,
    },
] satisfies Route[];
