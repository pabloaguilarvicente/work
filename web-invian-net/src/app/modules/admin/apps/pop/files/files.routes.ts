import { Route } from '@angular/router';
import { FilesDetailsComponent } from '@modules/admin/apps/pop/files/files-details/files-details.component';
import { FilesComponent } from '@modules/admin/apps/pop/files/files.component';

export default [
    {
        path: '',
        component: FilesComponent,
    },
    {
        path: 'details',
        component: FilesDetailsComponent,
    },
] satisfies Route[];
