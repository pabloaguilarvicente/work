import { Route } from '@angular/router';
import { MaterialCategoriesDetailsComponent } from '@modules/admin/settings/general/material-categories/material-categories-details/material-categories-details.component';
import { MaterialCategoriesListComponent } from '@modules/admin/settings/general/material-categories/material-categories-list/material-categories-list.component';

export default [
    {
        path: '',
        component: MaterialCategoriesListComponent,
    },
    {
        path: 'details',
        component: MaterialCategoriesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: MaterialCategoriesDetailsComponent,
    },
] satisfies Route[];
