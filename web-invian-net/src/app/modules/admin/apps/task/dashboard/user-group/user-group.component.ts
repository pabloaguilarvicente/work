import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DashboardFilters, DashboardGroupUsers } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-user-group',
    templateUrl: './user-group.component.html',
    imports: [TranslateModule, InvianTableComponent, MatButtonModule, MatIconModule, MatTooltipModule],
})
export class UserGroupComponent implements OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'user_group.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'user_group.label', visible: true },
        },
        {
            header: { key: 'total_users', label: 'users.label' },
            cell: 'total_users',
            type: 'text',
            sortable: true,
            hide: { label: 'users.label', visible: true },
        },
        {
            header: { key: 'total_licences', label: 'licences.label' },
            cell: 'total_licences',
            type: 'text',
            sortable: true,
            hide: { label: 'licences.label', visible: true },
        },
        {
            header: { key: 'total_orders', label: 'work_orders.label' },
            cell: 'total_orders',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.label', visible: true },
        },
        {
            header: { key: 'total_tasks', label: 'tasks.label' },
            cell: 'total_tasks',
            type: 'text',
            sortable: true,
            hide: { label: 'tasks.label', visible: true },
        },
        {
            header: { key: 'total_activities', label: 'activities.label' },
            cell: 'total_activities',
            type: 'text',
            sortable: true,
            hide: { label: 'activities.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'total_orders', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'task/custom/groups',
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
        private translateService: TranslateService
    ) {
        this.taskDashboardService.filters$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters: DashboardFilters) => {
                if (filters.selectedTab !== 'users_groups') return;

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

    getSort(value: Sort): void {
        this.sort = value;
    }

    public onCopy(data: DashboardGroupUsers): void {
        this.translateService
            .get([
                'user_group.label',
                'name.label',
                'users.label',
                'licences.label',
                'work_orders.label',
                'tasks.label',
                'activities.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    `*${resp['user_group.label']}*\n`,
                    `${resp['name.label']}: ${data.name}\n`,
                    `${resp['users.label']}: ${data.total_users}\n`,
                    `${resp['licences.label']}: ${data.total_licences}\n`,
                    `${resp['work_orders.label']}: ${data.total_orders}\n`,
                    `${resp['tasks.label']}: ${data.total_tasks}\n`,
                    `${resp['activities.label']}: ${data.total_activities}\n`,
                ].join('');
                this.clipboard.copy(message);
            });
    }
}
