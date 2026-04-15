import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { ActivitiesDetailsComponent } from '@modules/admin/apps/task/settings/general/activities/activities-details/activities-details.component';
import { BreakCategoriesDetailsComponent } from '@modules/admin/apps/task/settings/general/break-categories/break-categories-details/break-categories-details.component';
import { BreakDetailsComponent } from '@modules/admin/apps/task/settings/general/break/break-details/break-details.component';
import { GeneralSettingsTaskComponent } from '@modules/admin/apps/task/settings/general/general.component';
import { TaskCategoriesDetailsComponent } from '@modules/admin/apps/task/settings/general/task-categories/task-categories-details/task-categories-details.component';
import { TaskDetailsComponent } from '@modules/admin/apps/task/settings/general/task/task-details/task-details.component';
import { UsersGroupsDetailsComponent } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users-groups-details.component';
import { WorkOrdersCategoriesDetailsComponent } from '@modules/admin/apps/task/settings/general/work-orders-categories/work-orders-categories-details/work-orders-categories-details.component';

export default [
    {
        path: '',
        component: GeneralSettingsTaskComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'break/details',
        component: BreakDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'break/details/:id',
        component: BreakDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'break-categories/details',
        component: BreakCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'break-categories/details/:id',
        component: BreakCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },

    {
        path: 'tasks/details',
        component: TaskDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'tasks/details/:id',
        component: TaskDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'tasks-categories/details',
        component: TaskCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'tasks-categories/details/:id',
        component: TaskCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'work-orders-category/details',
        component: WorkOrdersCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'work-orders-category/details/:id',
        component: WorkOrdersCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'activities/details/:id',
        component: ActivitiesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'activities/details',
        component: ActivitiesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'users-groups/details',
        component: UsersGroupsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'users-groups/details/:id',
        component: UsersGroupsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
