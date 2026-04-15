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
import { DashboardBreaks, DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-breaks',
    templateUrl: './breaks.component.html',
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
export class BreaksComponent implements OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'duration_breaks', label: 'duration.break' },
            cell: 'duration_breaks',
            type: 'text',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'total_breaks', label: 'breaks.total' },
            cell: 'total_breaks',
            type: 'text',
            sortable: true,
            hide: { label: 'breaks.total', visible: true },
        },
        {
            header: { key: 'total_orders', label: 'work_orders.label' },
            cell: 'total_orders',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'total_breaks', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'task/custom/breaks/summary',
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
                if (filters.selectedTab !== 'breaks') return;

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

    public onCopy(data: DashboardBreaks): void {
        this.translateService
            .get(['breaks.label', 'name.label', 'duration.label', 'total.label'])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    `*${resp['breaks.label']}*\n`,
                    `Break: ${data.name}\n`,
                    `${resp['name.label']}: ${data.date_at}\n`,
                    `${resp['duration.label']}: ${this.InvianDurationPipe.transform(data.duration_breaks)}\n`,
                    `${resp['total.label']}: ${data.total}\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }
}
