import { Component } from '@angular/core';
import { CitiesComponent } from '@modules/admin/apps/task/dashboard/overview/cities/cities.component';
import { FrequentTaskComponent } from '@modules/admin/apps/task/dashboard/overview/frequent-task/frequent-task.component';
import { TopMaterialsComponent } from '@modules/admin/apps/task/dashboard/overview/top-materials/top-materials.component';
import { TopUsersComponent } from '@modules/admin/apps/task/dashboard/overview/top-users/top-users.component';
import { UnitTypesComponent } from '@modules/admin/apps/task/dashboard/overview/unit-types/unit-types.component';
import { WorkOrderDistributionComponent } from '@modules/admin/apps/task/dashboard/overview/work-order-distribution/work-order-distribution.component';
import { WorkOrderStatusComponent } from '@modules/admin/apps/task/dashboard/overview/work-order-status/work-order-status.component';

@Component({
    selector: 'task-dashboard-overview',
    templateUrl: './overview.component.html',
    imports: [
        WorkOrderStatusComponent,
        WorkOrderDistributionComponent,
        CitiesComponent,
        UnitTypesComponent,
        TopUsersComponent,
        FrequentTaskComponent,
        TopMaterialsComponent,
    ],
})
export class OverviewComponent {}
