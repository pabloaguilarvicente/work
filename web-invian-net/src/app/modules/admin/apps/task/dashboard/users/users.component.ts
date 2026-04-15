import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DashboardFilters, DashboardUsers } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-users',
    templateUrl: './users.component.html',
    imports: [TranslateModule, InvianTableComponent, MatButtonModule, MatIconModule, MatTooltipModule],
})
export class UsersComponent implements OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'avatar_url', label: 'photo.label' },
            cell: 'avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'photo.label', visible: true },
            settings: {
                avatar: (row) => {
                    return {
                        id: row.id,
                        name: row.name,
                        lastname: row.lastname,
                        avatar_url: row.avatar_url === 'invian-sources/images/profile.png' ? undefined : row.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'total_licences', label: 'licences.label' },
            cell: 'total_licences',
            type: 'text',
            sortable: true,
            hide: { label: 'units.label', visible: true },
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
        route: 'task/custom/users',
        params: {
            contains: { fields: ['name', 'lastname', 'fullname'] },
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
                if (filters.selectedTab !== 'users') return;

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

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onCopy(data: DashboardUsers): void {
        this.translateService
            .get([
                'users.label',
                'name.label',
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
                    `*${resp['users.label']}*\n`,
                    `${resp['name.label']}: ${data.name}\n`,
                    `${resp['licences.label']}: ${data.total_licences}\n`,
                    `${resp['work_orders.label']}: ${data.total_orders}\n`,
                    `${resp['tasks.label']}: ${data.total_tasks}\n`,
                    `${resp['activities.label']}: ${data.total_activities}\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }
}
