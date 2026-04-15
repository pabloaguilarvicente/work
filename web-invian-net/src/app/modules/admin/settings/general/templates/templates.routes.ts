import { Route } from '@angular/router';
import { TemplatesDetailsComponent } from '@modules/admin/settings/general/templates/templates-details/templates-details.component';
import { TemplatesListComponent } from '@modules/admin/settings/general/templates/templates-list/templates-list.component';

export default [
    {
        path: '',
        component: TemplatesListComponent,
    },
    {
        path: 'details/:id',
        component: TemplatesDetailsComponent,
    },
] satisfies Route[];
