import { Route } from '@angular/router';
import { DiscountCategoriesDetailsComponent } from '@modules/admin/settings/general/discount-categories/discount-categories-details/discount-categories-details.component';
import { DiscountCategoriesListComponent } from '@modules/admin/settings/general/discount-categories/discount-categories-list/discount-categories-list.component';

export default [
    {
        path: '',
        component: DiscountCategoriesListComponent,
    },
    {
        path: 'details',
        component: DiscountCategoriesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: DiscountCategoriesDetailsComponent,
    },
] satisfies Route[];
