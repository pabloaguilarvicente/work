import { Route } from '@angular/router';
import { ArtsDetailsComponent } from '@modules/admin/cms/arts/arts-details/arts-details.component';
import { ArtsListComponent } from '@modules/admin/cms/arts/arts-list/arts-list.component';
import { ArtsUploadComponent } from '@modules/admin/cms/arts/arts-upload/arts-upload.component';

export default [
    {
        path: '',
        component: ArtsListComponent,
    },
    {
        path: 'upload',
        component: ArtsUploadComponent,
    },
    {
        path: 'details/:id',
        component: ArtsDetailsComponent,
    },
] satisfies Route[];
