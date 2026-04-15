import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { OperationTypesDetailsComponent } from '@modules/admin/settings/general/operation-types/operation-types-details/operation-types-details.component';
import { OperationTypesListComponent } from '@modules/admin/settings/general/operation-types/operation-types-list/operation-types-list.component';

export default [
    {
        path: '',
        component: OperationTypesListComponent,
    },
    {
        path: 'details',
        component: OperationTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: OperationTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
