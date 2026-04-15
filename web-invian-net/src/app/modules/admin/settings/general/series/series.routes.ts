import { Route } from '@angular/router';
import { SeriesDetailsComponent } from '@modules/admin/settings/general/series/series-details/series-details.component';
import { SeriesListComponent } from '@modules/admin/settings/general/series/series-list/series-list.component';

export default [
    {
        path: '',
        component: SeriesListComponent,
    },
    {
        path: 'details',
        component: SeriesDetailsComponent,
    },
    {
        path: 'details/:id',
        component: SeriesDetailsComponent,
    },
] satisfies Route[];
