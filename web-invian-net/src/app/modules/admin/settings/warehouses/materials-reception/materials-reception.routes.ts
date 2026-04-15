import { Route } from '@angular/router';
import { MaterialsReceptionCreationComponent } from '@modules/admin/settings/warehouses/materials-reception/materials-reception-creation/materials-reception-creation.component';
import { MaterialsReceptionDetailsComponent } from '@modules/admin/settings/warehouses/materials-reception/materials-reception-details/materials-reception-details.component';
import { MaterialsReceptionListComponent } from '@modules/admin/settings/warehouses/materials-reception/materials-reception-list/materials-reception-list.component';

export default [
    {
        path: '',
        component: MaterialsReceptionListComponent,
    },
    {
        path: 'details',
        component: MaterialsReceptionCreationComponent,
    },
    {
        path: 'details/:id',
        component: MaterialsReceptionDetailsComponent,
    },
] satisfies Route[];
