import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { DiscountsDetailsComponent } from '@modules/admin/settings/general/discounts/discounts-details/discounts-details.component';
import { DiscountsListComponent } from '@modules/admin/settings/general/discounts/discounts-list/discounts-list.component';

export default [
    {
        path: '',
        component: DiscountsListComponent,
    },
    {
        path: 'details',
        component: DiscountsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: DiscountsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
