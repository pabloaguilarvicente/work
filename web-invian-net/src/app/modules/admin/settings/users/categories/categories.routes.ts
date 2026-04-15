import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { CategoriesDetailsComponent } from '@modules/admin/settings/users/categories/categories-details/categories-details.component';
import { CategoriesListComponent } from '@modules/admin/settings/users/categories/categories-list/categories-list.component';

export default [
    {
        path: '',
        component: CategoriesListComponent,
    },
    {
        path: 'details',
        component: CategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: CategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
