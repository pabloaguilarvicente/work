/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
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
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.service';
import { WorkOrdersActivitiesService } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, get, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-unassigned-activities',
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
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class WODetailsUnassignedActivitiesComponent implements OnInit, AfterViewInit, OnDestroy {
    @Input() workOrderId?: number;
    @Input() isEditable = false;

    private activities?: any[];
    private dataSource?: any[];
    private search!: string;
    private onDestroy = new Subject<void>();

    public filteredDataSource?: any[];
    public resultsLength = 0;
    public loading = true;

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
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private activitiesService: ActivitiesService,
        private WorkOrdersActivitiesService: WorkOrdersActivitiesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.WorkOrdersActivitiesService.onAssignedActivity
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
            fields: ['id', 'name', 'description', 'type', 'required', 'task'],
            sort: { ['id']: SortDirection.DESC },
            paginate: false,
            assigned: false,
            work_order_id: this.workOrderId,
        };
        return setParams(defaultParams, params);
    }

    private formatResponse(response: ResponseI): void {
        this.resultsLength = get(response, 'total') as unknown as number;
        this.dataSource = cloneDeep(
            response.data.map((item: any) => {
                item.type = get(TypeElementsData, item.type);
                return item;
            })
        );
        this.loading = false;
        this.getSearch(this.search);
    }

    private getActivities(): void {
        this.activitiesService.getTasksActivities(this.getParams()).subscribe({
            next: (response) => {
                this.activities = response.data;
                this.formatResponse(response);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value!;
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.task.name), toLower(value)) : true))
        );
    }

    public assignActivity(row: any): void {
        row.loading = true;
        this.WorkOrdersActivitiesService.assignWorkOrderActivity({
            work_orders_id: this.workOrderId,
            tasks_activities_id: row.id,
        }).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getActivities();
                this.WorkOrdersActivitiesService.unassignedActivityObs(true);
            },
            error: () => {
                row.loading = false;
            },
        });
    }
}
