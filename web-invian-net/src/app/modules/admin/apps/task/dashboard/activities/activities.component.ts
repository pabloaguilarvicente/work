import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DashboardActivities, DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-activities',
    templateUrl: './activities.component.html',
    imports: [
        TranslateModule,
        InvianTableComponent,
        InvianDurationPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
    ],
    providers: [InvianDurationPipe],
})
export class ActivitiesComponent implements OnDestroy {
    dataSource: DashboardActivities[] = [];
    resultsLength = 0;

    columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'licences', label: 'licences.label' },
            cell: 'total_licences',
            type: 'text',
            sortable: true,
            hide: { label: 'licences.label', visible: true },
        },
        {
            header: { key: 'orders', label: 'work_orders.label' },
            cell: 'total_orders',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.label', visible: true },
        },
        {
            header: { key: 'activities', label: 'activities.label' },
            cell: 'total_activities',
            type: 'text',
            sortable: true,
            hide: { label: 'activities.label', visible: true },
        },
        {
            header: { key: 'second_duration_total', label: 'duration.activity' },
            cell: 'second_duration_average',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'second_duration_average', label: 'average.activity' },
            cell: 'second_duration_total',
            type: 'template',
            sortable: true,
            hide: { label: 'average.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    sort: Sort = { active: 'id', direction: SortDirection.DESC };

    serviceParams: ServiceParams = {
        route: 'task/custom/activities',
        params: {
            contains: { fields: ['name'] },
            type_licences: 'unit',
            ranges: {
                start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            } as DateRange<string>,
            unit_types: null,
        },
    };

    private onDestroy = new Subject<void>();

    constructor(
        private clipboard: Clipboard,
        private taskDashboardService: TaskDashboardService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService,
        private InvianDurationPipe: InvianDurationPipe
    ) {
        this.taskDashboardService.filters$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters: DashboardFilters) => {
                if (filters.selectedTab !== 'activities') return;

                const newParams = merge(cloneDeep(this.serviceParams.params), filters.params);

                if (isEqual(this.serviceParams.params, newParams)) return;

                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', newParams));
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */

    getColumns(value: Columns[]): void {
        this.columns = value;
    }

    getSort(value: Sort): void {
        this.sort = value;
    }

    getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    onCopy(data: DashboardActivities): void {
        this.translateService
            .get([
                'activities.label',
                'name.label',
                'tasks.label',
                'category.label',
                'licences.label',
                'work_orders.label',
                'duration.label',
                'average.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    `*${resp['activities.label']}*\n`,
                    `${resp['name.label']}: ${data.name}\n`,
                    `${resp['work_orders.label']}: ${data.total_orders}\n`,
                    `${resp['licences.label']}: ${data.total_licences}\n`,
                    `${resp['tasks.label']}: ${data.total_tasks}\n`,
                    `${resp['duration.label']}: ${this.InvianDurationPipe.transform(data.second_duration_total)}\n`,
                    `${resp['average.label']}: ${this.InvianDurationPipe.transform(data.second_duration_average)}\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }
}
