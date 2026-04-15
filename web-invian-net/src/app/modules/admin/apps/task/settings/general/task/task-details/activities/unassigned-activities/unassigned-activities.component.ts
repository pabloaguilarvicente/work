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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TypeElement, TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.service';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'vta-tasks-unassigned-activities',
    templateUrl: './unassigned-activities.component.html',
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
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        InvianCallbackPipe,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedActivitiesComponent implements OnInit, OnDestroy {
    private taskId?: number;
    private onDestroy = new Subject<void>();

    public resultsLength = 0;
    public loading = true;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'task/activities',
        params: {
            fields: ['id', 'name', 'description', 'type'],
            contains: { fields: ['name'] },
            assigned: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private tasksService: TaskService,
        private activitiesService: ActivitiesService
    ) {
        this.tasksService
            .getTaskId()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((id: number) => {
                this.taskId = id;
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params.task_id', this.taskId));
                this.loading = false;
            });
    }

    ngOnInit(): void {
        this.activitiesService.onUnassignedActivity.pipe(takeUntil(this.onDestroy)).subscribe((response: boolean) => {
            if (response) {
                this.serviceParams = cloneDeep(this.serviceParams);
            }
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onAddRow(id: number): void {
        this.activitiesService
            .addTasksActivity({
                activities_id: id,
                tasks_id: this.taskId,
            })
            .subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.activitiesService.assignedActivityObs(true);
                    this.serviceParams = cloneDeep(this.serviceParams);
                },
                error: () => {
                    this.serviceParams = cloneDeep(this.serviceParams);
                },
            });
    }

    public formatResponse(resp: string): TypeElement {
        return get(TypeElementsData, resp);
    }
}
