import { Route } from '@angular/router';
import { IncidenceCategoriesDetailsComponent } from '@modules/admin/settings/general/incidence-categories/incidence-categories-details/incidence-categories-details.component';
import { IncidenceCategoriesListComponent } from '@modules/admin/settings/general/incidence-categories/incidence-categories-list/incidence-categories-list.component';

export default [
    {
        path: '',
        component: IncidenceCategoriesListComponent,
    },
    {
        path: 'details',
        component: IncidenceCategoriesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: IncidenceCategoriesDetailsComponent,
    },
] satisfies Route[];
