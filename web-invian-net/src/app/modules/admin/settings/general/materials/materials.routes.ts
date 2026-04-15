import { Route } from '@angular/router';
import { MaterialsDetailsComponent } from '@modules/admin/settings/general/materials/materials-details/materials-details.component';
import { MaterialsListComponent } from '@modules/admin/settings/general/materials/materials-list/materials-list.component';

export default [
    {
        path: '',
        component: MaterialsListComponent,
    },
    {
        path: 'details',
        component: MaterialsDetailsComponent,
    },
    {
        path: 'details/:id',
        component: MaterialsDetailsComponent,
    },
] satisfies Route[];
