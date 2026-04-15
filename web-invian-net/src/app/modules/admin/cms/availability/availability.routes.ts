import { Route } from '@angular/router';
import { AvailabilityComponent } from '@modules/admin/cms/availability/availability.component';
import { PlaylistComponent } from '@modules/admin/cms/playlist/playlist.component';

export default [
    {
        path: '',
        component: AvailabilityComponent,
    },
    {
        path: 'playlist',
        component: PlaylistComponent,
    },
] satisfies Route[];
