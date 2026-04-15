import { Component, OnDestroy, ViewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { WODetailsAssignedActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/assigned-activities/assigned-activities.component';
import { ResultsActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/results-activities/results-activities.component';
import { WODetailsUnassignedActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/unassigned-activities/unassigned-activities.component';
import { WODetailsBasicInformationComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/basic-information/basic-information.component';
import { WODetailsMaterialsComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/materials/materials.component';
import { WODetailsAssignedUsersGroupsComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users-groups/assigned-users-groups/assigned-users-groups.component';
import { WODetailsUnassignedUsersGroupsComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users-groups/unassigned-users-groups/unassigned-users-groups.component';
import { WODetailsAssignedUsersComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users/assigned-users/assigned-users.component';
import { WODetailsUnassignedUsersComponent } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users/unassigned-users/unassigned-users.component';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { WorkOrdersService } from '@modules/admin/apps/task/work-orders/work-orders.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-work-orders-details',
    templateUrl: './work-orders-details.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatStepperModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        FuseAlertComponent,
        TranslateModule,
        ResultsActivitiesComponent,
        InvianHeaderDetailsComponent,
        WODetailsMaterialsComponent,
        WODetailsUnassignedUsersGroupsComponent,
        WODetailsAssignedUsersGroupsComponent,
        WODetailsAssignedUsersComponent,
        WODetailsUnassignedUsersComponent,
        WODetailsAssignedActivitiesComponent,
        WODetailsUnassignedActivitiesComponent,
        WODetailsBasicInformationComponent,
    ],
})
export class WODetailsComponent implements OnDestroy {
    @ViewChild(MatStepper) stepper?: MatStepper;

    private selectedRoutes = {
        select: null,
        disable: null,
    };
    private isInDateRange = false;
    private onDestroy = new Subject<void>();

    public workOrderId?: number;
    public workOrder?: WorkOrders;
    public selectedGroups = {
        select: null,
        disable: null,
    };
    public completed = {
        basic_information: false,
        activities: false,
        users: false,
        units: false,
        materials: false,
    };
    public isEditable = false;
    public isFromMap = false;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private workOrdersService: WorkOrdersService,
        private workOrdersDetailsService: WorkOrdersDetailsService
    ) {
        // if it comes from map
        this.activatedRoute.fragment.subscribe((fragment) => {
            if (fragment === 'work-order-map') {
                this.isFromMap = true;
            }
        });

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.workOrderId = parseInt(params['id']);
                this.getWorkOrder();
            }
        });

        this.getCompleteObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCyle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private isDateBetweenDates(dateToCheck: Date, startDate?: string, endDate?: string): boolean {
        if (!startDate || !endDate) {
            return false;
        }
        const start = new Date(startDate);
        const end = new Date(endDate);

        return dateToCheck >= start && dateToCheck <= end;
    }

    private getCompleteObs(): void {
        this.workOrdersDetailsService
            .getCompleteStepObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((value) => {
                this.completeStep(value);
            });
    }

    private completeStep(value: string): void {
        if (value in this.completed) {
            this.completed = cloneDeep(set(this.completed, value, true));
            if (value === 'basic_information' && this.isEditable) {
                const request = {
                    ...this.workOrder,
                    start_date: Dates.format(this.workOrder?.start_date ?? null, DateFormat.DATETIME_01),
                };
                if (this.workOrder?.id) {
                    this.workOrdersService.editWorkOrder(request, this.workOrder.id).subscribe({
                        next: (response: ResponseI) => {
                            this.workOrder = response.data;
                        },
                    });
                }
            }
            setTimeout(() => {
                this.stepper?.next();
            });
        }
    }

    private getWorkOrder(): void {
        this.workOrdersService.getWorkOrder(this.workOrderId!).subscribe({
            next: (response: ResponseI) => {
                this.workOrder = response.data;
                this.isInDateRange = this.isDateBetweenDates(
                    new Date(),
                    this.workOrder?.start_date,
                    this.workOrder?.finalized?.at
                );
                this.isEditable =
                    this.workOrder?.status !== 'canceled' &&
                    this.workOrder?.status !== 'finalized' &&
                    this.isInDateRange;

                this.workOrder!.start_time = Dates.format(this.workOrder!.start_date!, DateFormat.HOUR_01);
                this.workOrdersDetailsService.setWorkOrderObservable(this.workOrder!);
                this.setValues();
            },
        });
    }

    private setValues(): void {
        this.completed.basic_information = true;
        this.completed.activities = true;
        this.completed.users = true;
        this.completed.units = true;
        this.completed.materials = true;

        if (this.workOrder!.groups?.length) {
            // **** La OT tiene grupos asignados
            this.selectedGroups = cloneDeep(set(this.selectedGroups, 'select', 'groups'));
            this.selectedGroups = cloneDeep(set(this.selectedGroups, 'disable', 'users'));
        } else {
            // **** La OT NO tiene grupos asignados
            this.selectedGroups = cloneDeep(set(this.selectedGroups, 'select', 'users'));
            this.selectedGroups = cloneDeep(set(this.selectedGroups, 'disable', 'groups'));
        }

        if (this.workOrder!.routes?.length) {
            // **** La OT tiene rutas asignadas
            this.selectedRoutes = cloneDeep(set(this.selectedRoutes, 'select', 'routes'));
            this.selectedRoutes = cloneDeep(set(this.selectedRoutes, 'disable', 'units'));
        } else {
            // **** La OT NO tiene rutas asignadas
            this.selectedRoutes = cloneDeep(set(this.selectedRoutes, 'select', 'units'));
            this.selectedRoutes = cloneDeep(set(this.selectedRoutes, 'disable', 'routes'));
        }
    }

    private return(): void {
        if (this.isFromMap) {
            this.router.navigate(['/apps/task/work-order-results'], {
                fragment: 'work-order-map',
            });
        } else {
            this.router.navigate(['/apps/task/work-orders']);
        }
    }
}
