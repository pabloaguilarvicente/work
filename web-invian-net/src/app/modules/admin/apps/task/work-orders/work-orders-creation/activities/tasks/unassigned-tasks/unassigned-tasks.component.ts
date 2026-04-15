/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { Columns } from '@invian/components/table/table.models';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-unassigned-tasks',
    templateUrl: './unassigned-tasks.component.html',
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
        TranslateModule,
        InvianTableComponent,
    ],
})
export class WOCreationUnassignedTasksComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private tasks: any[] = [];
    private dataSource: any[] = [];
    private onDestroy = new Subject<void>();

    public loading = true;
    public filteredDataSource: any[] = [];
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'activities', label: 'activities.label' },
            cell: 'activities',
            type: 'template',
            sortable: false,
            hide: { label: 'activities.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.getTasksObs();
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

    private getTasksObs(): void {
        this.workOrdersNewService
            .getTasksObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.tasks = data;
                this.dataSource = data.filter((element) => element.selected === false);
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

    public assignActivity(data: any): void {
        this.tasks.forEach((item) => {
            if (item.id === data.id) item.selected = true;
        });
        this.workOrdersNewService.setTasksObservable(this.tasks);
    }
}
