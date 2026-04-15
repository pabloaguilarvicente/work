import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { WarehousesDetailsComponent } from '@modules/admin/settings/warehouses/warehouses/warehouses-details/warehouses-details.component';
import { WarehousesListComponent } from '@modules/admin/settings/warehouses/warehouses/warehouses-list/warehouses-list.component';

export default [
    {
        path: '',
        component: WarehousesListComponent,
    },
    {
        path: 'details',
        component: WarehousesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: WarehousesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
