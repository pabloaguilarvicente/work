import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { TransactionCategoriesDetailsComponent } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories-details/transaction-categories-details.component';
import { TransactionCategoriesListComponent } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories-list/transaction-categories-list.component';

export default [
    {
        path: '',
        component: TransactionCategoriesListComponent,
    },
    {
        path: 'details',
        component: TransactionCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: TransactionCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
