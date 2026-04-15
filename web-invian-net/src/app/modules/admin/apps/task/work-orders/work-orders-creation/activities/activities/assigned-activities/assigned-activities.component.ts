import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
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
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-assigned-activities',
    templateUrl: './assigned-activities.component.html',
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
        TranslateModule,
        InvianTableComponent,
    ],
})
export class WOCreationAssignedActivitiesComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private activities: TasksActivity[] = [];
    private dataSource: TasksActivity[] = [];
    private onDestroy = new Subject<void>();

    public filteredDataSource: TasksActivity[] = [];
    public resultsLength = 0;
    public loading = true;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'task.name', label: 'task.label' },
            cell: 'task.name',
            type: 'text',
            sortable: true,
            hide: { label: 'task.label', visible: true },
        },
        {
            header: { key: 'type.key', label: 'type.label' },
            cell: 'type.key',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.getActivitiesObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && changes['search'].firstChange === false) {
            this.getSearch(this.search);
        }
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
                this.activities = data;
                this.dataSource = data.filter((element) => element.selected === true);
                this.getSearch(this.search);
                this.loading = false;
            });
    }

    private getSearch(value: string | null): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.name), toLower(value)) : true))
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public unassign(id: number): void {
        this.activities.forEach((item: TasksActivity) => {
            if (item.id === id) item.selected = false;
        });
        this.workOrdersNewService.setActivitiesObservable(this.activities);
    }
}
