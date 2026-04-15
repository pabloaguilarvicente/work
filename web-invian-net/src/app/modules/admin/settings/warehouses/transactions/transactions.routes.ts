import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { TransactionsDetailsComponent } from '@modules/admin/settings/warehouses/transactions/transactions-details/transactions-details.component';

export default [
    {
        path: 'details/:id',
        component: TransactionsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
