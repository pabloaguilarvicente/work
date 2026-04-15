/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { Ubication } from '@invian/components/google-map/google-map.model';
import { InvianGoogleMapDialogComponent } from '@invian/components/google-map/invian-google-map-dialog/google-map-dialog.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { TaskActivitities } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { WorkOrdersActivitiesService } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.service';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, get, includes, toLower } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'work-orders-results-activities',
    templateUrl: './results-activities.component.html',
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
        InvianMediaFilesComponent,
        InvianProgressBarComponent,
    ],
})
export class ResultsActivitiesComponent implements OnDestroy, AfterViewInit {
    @Input() workOrderId?: number;
    @Input() isEditable = false;

    private dataSource: any[] = [];
    private search!: string;
    private onDestroy = new Subject<void>();

    public resultsLength = 0;
    public filteredDataSource?: any[];

    public columns: Columns[] = [
        {
            header: { key: 'position', label: 'N°' },
            cell: 'position',
            type: 'text',
            sortable: true,
            hide: { label: 'position.label', visible: true },
        },
        {
            header: { key: 'activity.name', label: 'activity.label' },
            cell: 'activity.name',
            type: 'template',
            sortable: true,
            hide: { label: 'activity.label', visible: true },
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
            header: { key: 'details', label: 'details.label' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'details.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private workOrdersDetailsService: WorkOrdersDetailsService,
        private workOrdersActivitiesService: WorkOrdersActivitiesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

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
            fields: ['id', 'value', 'position', 'task', 'activity'],
            sort: { ['position']: SortDirection.ASC },
            paginate: false,
            type_licences: 'all',
            work_orders: this.workOrderId,
        };
        return setParams(defaultParams, params);
    }

    private getActivities(): void {
        this.workOrdersActivitiesService.getActivities(this.getParams()).subscribe({
            next: (response) => {
                this.formatResponse(response);
            },
        });
    }

    private formatResponse(response: ResponseI): void {
        this.dataSource = response.data.map((item: any) => {
            item.activity.type = get(TypeElementsData, item.activity.type);
            return item;
        });
        this.getSearch(this.search);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public Hooks methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value!;
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter(
                (x: any) =>
                    (value ? includes(toLower(x.task.name), toLower(value)) : true) ||
                    (value ? includes(toLower(x.activity.name), toLower(value)) : true)
            )
        );
    }

    public openDialogMaps(data: TaskActivitities, coordinates: number[]): void {
        this.matDialog.open(InvianGoogleMapDialogComponent, {
            data: {
                latitude: coordinates[0],
                longitude: coordinates[1],
            } as Ubication,
            width: '100%',
            maxWidth: '600px',
        });
    }

    public goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('activities');
    }
}
