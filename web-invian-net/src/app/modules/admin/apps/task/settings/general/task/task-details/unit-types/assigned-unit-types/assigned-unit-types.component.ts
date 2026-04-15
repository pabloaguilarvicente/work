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
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UnitTypesService } from '@modules/admin/apps/task/settings/general/task/task-details/unit-types/unit-types.service';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'vta-tasks-assigned-unit-types',
    templateUrl: './assigned-unit-types.component.html',
    imports: [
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
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class AssignedUnitTypesComponent implements OnInit, OnDestroy {
    private taskId?: number;
    private onDestroy = new Subject<void>();

    public resultsLength = 0;
    public loading = true;
    public columns: Columns[] = [
        {
            header: { key: 'unit_type.name', label: 'name.label' },
            cell: 'unit_type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'unit_type.description', label: 'description.label' },
            cell: 'unit_type.description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public serviceParams: ServiceParams = {
        route: 'task/tasks/units/types',
        params: {
            fields: ['id', 'unit_type.id', 'unit_type.name', 'unit_type.description'],
            contains: { fields: ['unit_type.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private tasksService: TaskService,
        private tasksUnitTypesService: UnitTypesService
    ) {
        this.tasksService
            .getTaskId()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((id: number) => {
                this.taskId = id;
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params.tasks', this.taskId));
                this.loading = false;
            });
    }

    ngOnInit(): void {
        this.tasksUnitTypesService.onAssignedUnitType.pipe(takeUntil(this.onDestroy)).subscribe((response: boolean) => {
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

    public onDeleteRow(id: number): void {
        this.tasksUnitTypesService.deleteTasksUnitType(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.tasksUnitTypesService.unassignedUnitTypeObs(true);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
