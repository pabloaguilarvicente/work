/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, Input, OnDestroy, OnInit } from '@angular/core';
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
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { WorkOrdersActivity } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.model';
import { WorkOrdersActivitiesService } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.service';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-assigned-activities',
    templateUrl: './assigned-activities.component.html',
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
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class WODetailsAssignedActivitiesComponent implements OnInit, AfterViewInit, OnDestroy {
    @Input() workOrderId?: number;
    @Input() isEditable = false;

    private dataSource?: WorkOrdersActivity[];
    private search!: string;
    private onDestroy = new Subject<void>();

    public filteredDataSource?: WorkOrdersActivity[];
    public resultsLength = 0;
    public loading = true;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'activity.name', label: 'name.label' },
            cell: 'activity.name',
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
            header: { key: 'activity.type', label: 'type.label' },
            cell: 'activity.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                disable: (row) => !this.isEditable || row.loading,
                tooltip: () => {
                    return !this.isEditable ? 'work_orders.can_not_edit' : 'delete.label';
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private workOrdersDetailsService: WorkOrdersDetailsService,
        private workOrdersActivitiesService: WorkOrdersActivitiesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.workOrdersActivitiesService.onUnassignedActivity
            .pipe(takeUntil(this.onDestroy))
            .subscribe((res: boolean) => {
                if (res) {
                    this.getActivities();
                }
            });
    }

    ngAfterViewInit(): void {
        this.getActivities();
    }

    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            fields: ['id', 'task', 'activity', 'value'],
            sort: { ['id']: SortDirection.DESC },
            paginate: false,
            type_licences: 'all',
            work_orders: this.workOrderId,
        };
        return setParams(defaultParams, params);
    }

    private getActivities(): void {
        this.workOrdersActivitiesService.getActivities(this.getParams()).subscribe((response) => {
            this.formatResponse(response.data);
        });
    }

    private formatResponse(data: WorkOrdersActivity[]): void {
        this.dataSource = data.map((item) => {
            item.activity.type = get(TypeElementsData, item.activity.type);
            return item;
        });
        this.workOrdersDetailsService.setworkOrderTasksObservable(this.dataSource);
        this.getSearch(this.search);
        this.loading = false;
    }

    private unassignActivity(row: any) {
        row.loading = true;
        this.workOrdersActivitiesService.unassignWorkOrderActivity(row.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getActivities();
                this.workOrdersActivitiesService.assignedActivityObs(true);
            },
            error: () => {
                row.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value ?? '';
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.task.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('activities');
    }
}
