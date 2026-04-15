import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { FaceTypesDetailsComponent } from '@modules/admin/settings/inventory/face-types/face-types-details/face-types-details.component';
import { FaceTypesListComponent } from '@modules/admin/settings/inventory/face-types/face-types-list/face-types-list.component';

export default [
    {
        path: '',
        component: FaceTypesListComponent,
    },
    {
        path: 'details',
        component: FaceTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: FaceTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
