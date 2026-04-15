import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { TagsDetailsComponent } from '@modules/admin/settings/inventory/tags/tags-details/tags-details.component';
import { TagsListComponent } from '@modules/admin/settings/inventory/tags/tags-list/tags-list.component';

export default [
    {
        path: '',
        component: TagsListComponent,
    },
    {
        path: 'details',
        component: TagsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'details/:id',
        component: TagsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
