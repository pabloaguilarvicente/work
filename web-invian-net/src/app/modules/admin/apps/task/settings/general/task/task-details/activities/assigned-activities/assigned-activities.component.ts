import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { AsyncPipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TypeElement, TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.service';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { TranslateModule } from '@ngx-translate/core';
import { RelocateDialogComponent } from '@shared/components/dialogs/relocate/relocate-dialog.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { get } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'vta-tasks-assigned-activities',
    templateUrl: './assigned-activities.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatTableModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        DragDropModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianCallbackPipe,
        AsyncPipe,
    ],
})
export class AssignedActivitiesComponent implements AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

    private taskId?: number;
    private onDestroy = new Subject<void>();

    public searchControl = new FormControl<string | null>(null);
    public resultsLength = 0;
    public loading = false;
    public displayedColumns: string[] = ['position', 'name', 'type', 'options'];
    public dataSource = new MatTableDataSource<TasksActivity>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private tasksService: TaskService,
        private activitiesService: ActivitiesService,
        private invianConfirmation: InvianConfirmationService,
        private matDialog: MatDialog
    ) {
        this.tasksService
            .getTaskId()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((id: number) => {
                this.taskId = id;
                setTimeout(() => {
                    this.getTasksActivities();
                });
            });
    }

    ngAfterViewInit(): void {
        this.activitiesService.onAssignedActivity.pipe(takeUntil(this.onDestroy)).subscribe((response: boolean) => {
            if (response) {
                this.getTasksActivities();
            }
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getTasksActivities(): void {
        this.loading = true;
        this.activitiesService.getTasksActivities(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource.data = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: ['id', 'name', 'description', 'type', 'enabled', 'visible', 'required', 'position'],
            contains: {
                fields: ['name'],
                text: this.searchControl.value,
            },
            sort: { position: SortDirection.DESC },
            offset: this.paginator.pageIndex + 1,
            limit: this.paginator.pageSize,
        };

        const params: QueryParams = {
            tasks: [this.taskId],
        };

        return setParams(defaultParams, params);
    }

    private updateTasksActivity(id: number, params: Partial<TasksActivity>): void {
        this.activitiesService.saveTasksActivity(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getTasksActivities();
            },
            error: () => {
                this.getTasksActivities();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(): void {
        this.paginator.pageIndex = 0;
        this.getTasksActivities();
    }

    public formatResponse(resp: string): TypeElement {
        return get(TypeElementsData, resp);
    }

    public onDeleteRow(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.activitiesService.deleteTasksActivity(id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);
                            this.activitiesService.unassignedActivityObs(true);
                            this.getTasksActivities();
                        },
                        error: () => {
                            this.getTasksActivities();
                        },
                    });
                }
            });
    }

    public setPageSize(event: PageEvent): void {
        this.pageSizeService.setPageSize(event.pageSize);
        this.getTasksActivities();
    }

    public relocateDialog(data: TasksActivity): void {
        const dialogRef = this.matDialog.open(RelocateDialogComponent, {
            data: {
                position: data.position,
                total: this.resultsLength,
            },
            width: '500px',
            maxHeight: '90vh',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((newPosition) => {
            if (!newPosition) return;
            this.updateTasksActivity(data.id, { position: newPosition });
        });
    }

    public drop(event: CdkDragDrop<TasksActivity[]>): void {
        if (event.previousIndex === event.currentIndex) return;

        const previousElement = event.container.data[event.previousIndex];
        const currentElement = event.container.data[event.currentIndex];

        moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);

        this.dataSource.data = event.container.data;

        this.updateTasksActivity(previousElement.id, { position: currentElement.position });
    }

    public toggleVisibility(data: TasksActivity): void {
        if (!data.visible) {
            this.updateTasksActivity(data.id, { visible: !data.visible });
            return;
        }

        this.invianConfirmation
            .hideLicence({ title: 'hide_activity.label', message: 'hide_activity.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateTasksActivity(data.id, { visible: !data.visible });
                }
            });
    }

    public toggleDisponibility(data: TasksActivity): void {
        if (!data.enabled) {
            this.updateTasksActivity(data.id, { enabled: !data.enabled });
            return;
        }

        this.invianConfirmation
            .disableLicence({ title: 'disable_activity.label', message: 'disable_activity.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateTasksActivity(data.id, { enabled: !data.enabled });
                }
            });
    }

    public toggleRequire(data: TasksActivity): void {
        if (data.required) {
            this.updateTasksActivity(data.id, { required: !data.required });
            return;
        }

        this.invianConfirmation
            .requireActivity()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateTasksActivity(data.id, { required: !data.required });
                }
            });
    }
}
