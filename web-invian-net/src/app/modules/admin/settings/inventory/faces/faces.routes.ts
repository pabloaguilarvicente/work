import { Route } from '@angular/router';
import { FacesListComponent } from '@modules/admin/settings/inventory/faces/faces-list/faces-list.component';

export default [
    {
        path: '',
        component: FacesListComponent,
    },
] satisfies Route[];
