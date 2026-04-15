/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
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
import { MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.service';
import { WOCreationAssignedActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/activities/activities/assigned-activities/assigned-activities.component';
import { WOCreationUnassignedActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/activities/activities/unassigned-activities/unassigned-activities.component';
import { WOCreationAssignedTasksComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/activities/tasks/assigned-tasks/assigned-tasks.component';
import { WOCreationUnassignedTasksComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/activities/tasks/unassigned-tasks/unassigned-tasks.component';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { get, orderBy } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-activities',
    templateUrl: './activities.component.html',
    imports: [
        NgClass,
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
        TranslateModule,
        InvianSearchOptionComponent,
        WOCreationUnassignedActivitiesComponent,
        WOCreationUnassignedTasksComponent,
        WOCreationAssignedActivitiesComponent,
        WOCreationAssignedTasksComponent,
    ],
})
export class WOCreationActivitiesComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private viewLicences = 'licences';

    public search = {
        unassigned: '',
        assigned: '',
    };
    public selectedOption = 'activities';
    public selectionOptions = [
        {
            value: 'activities',
            label: 'activities.label',
        },
        {
            value: 'tasks',
            label: 'tasks.label',
        },
    ];
    public loading = true;
    public activities: TasksActivity[] = [];
    public tasks: any[] = [];

    /**
     * Constructor
     */
    constructor(
        private workOrdersNewService: WorkOrdersCreationService,
        private activitiesService: ActivitiesService
    ) {
        this.getViewLicences();
        this.getActivitiesObs();
        this.getTasksObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getActivities();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getActivitiesObs(): void {
        this.workOrdersNewService
            .getActivitiesObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.activities = data.filter((element) => element.selected === true);
            });
    }

    private getTasksObs(): void {
        this.workOrdersNewService
            .getTasksObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.tasks = data.filter((element) => element.selected === true);
            });
    }

    private getViewLicences(): void {
        this.workOrdersNewService
            .getViewLicences()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.viewLicences = data;
                this.getActivities();
            });
    }

    private getParams(): QueryParams {
        const defaultParams = {
            fields: [
                'id',
                'activity_id',
                'name',
                'description',
                'type',
                'required',
                'position',
                'task.id',
                'task.name',
            ],
            sort: { position: SortDirection.ASC },
            paginate: false,
        };
        const params = {
            pop_configured_activities: this.viewLicences === 'campaigns' ? true : null,
            exclude_types: this.viewLicences !== 'campaigns' ? 'pop' : null,
        };
        return setParams(defaultParams, params);
    }

    private getActivities(): void {
        this.activitiesService.getTasksActivities(this.getParams()).subscribe({
            next: (response) => {
                const activities = orderBy(this.formatResponse(response.data), 'task.id', 'desc');
                this.workOrdersNewService.setActivitiesObservable(activities);
                this.workOrdersNewService.setTasksObservable(this.groupTasks(activities));
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private formatResponse(data: TasksActivity[]): TasksActivity[] {
        data.forEach((item) => {
            item.type = get(TypeElementsData, item.type);
            item.selected = false;
            item.status = 'pending';
        });
        return data;
    }

    private groupTasks(activities: any[]): any[] {
        const groupedTasks = activities.reduce((result, activity) => {
            const task = activity.task;
            const existingGroup = result.find((group: any) => group.name === task.name);

            if (existingGroup) {
                existingGroup.activities.push(activity);
            } else {
                result.push({
                    ...task,
                    selected: false,
                    activities: [activity],
                });
            }

            return result;
        }, []);

        return groupedTasks;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null, option: 'unassigned' | 'assigned'): void {
        this.search[option] = value ?? '';
    }

    public selectOption(option: string): void {
        if (this.selectedOption === option) return;

        this.selectedOption = option;
        this.getActivities();
    }

    public goForward(): void {
        this.workOrdersNewService.setCompleteStepObservable('activities');
    }
}
