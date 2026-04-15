import { Route } from '@angular/router';
import { PlaylistComponent } from '@modules/admin/cms/playlist/playlist.component';
import { PlaylistTemporaryReportComponent } from '@modules/admin/cms/playlist/temporary-report/temporary-report.component';

export default [
    {
        path: '',
        component: PlaylistComponent,
    },
    {
        path: 'report',
        component: PlaylistTemporaryReportComponent,
    },
] satisfies Route[];
