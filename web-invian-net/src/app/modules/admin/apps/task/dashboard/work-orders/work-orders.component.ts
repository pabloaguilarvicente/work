import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { WorkOrder } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { parse, subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-work-orders',
    templateUrl: './work-orders.component.html',
    imports: [
        TranslateModule,
        InvianTableComponent,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianDurationPipe,
    ],
    providers: [InvianDurationPipe],
})
export class WorkOrdersComponent implements OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'generated.name', label: 'created_by.label' },
            cell: 'generated.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.generated) return null;
                    return row.generated.name + ' ' + row.generated.lastname;
                },
                avatar: (row) => {
                    if (!row.generated) return null;
                    return {
                        id: row.generated.id,
                        name: row.generated.name,
                        lastname: row.generated.lastname,
                        avatar_url:
                            row.generated.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.generated.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'code', label: 'code.label' },
            cell: 'code',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'category.name', label: 'category.label' },
            cell: 'category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'started.at', label: 'start_date.label' },
            cell: 'started.at',
            type: 'template',
            sortable: true,
            hide: { label: 'start_date.label', visible: true },
        },
        {
            header: { key: 'finalized.name', label: 'finalized.by' },
            cell: 'finalized.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'finalized.by', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.finalized) return null;
                    return row.finalized.name + ' ' + row.finalized.lastname;
                },
                avatar: (row) => {
                    if (!row.finalized) return null;
                    return {
                        id: row.finalized.id,
                        name: row.finalized.name,
                        lastname: row.finalized.lastname,
                        avatar_url:
                            row.finalized.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.finalized.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'finalized.at', label: 'end_date.label' },
            cell: 'finalized.at',
            type: 'template',
            sortable: true,
            hide: { label: 'end_date.label', visible: true },
        },
        {
            header: { key: 'duration', label: 'duration.work_order' },
            cell: 'difference',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'priority',
            sortable: true,
            hide: { label: 'priority.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'task/workorders',
        params: {
            contains: { fields: ['code'] },
            status: 'finalized',
            ranges: {
                start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            } as DateRange<string>,
            type_licences: 'unit',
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
                if (filters.selectedTab !== 'work_orders') return;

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

    public onCopy(data: WorkOrder): void {
        this.translateService
            .get([
                'work_order.label',
                'code.label',
                'category.label',
                'created_by.label',
                'finalized.by',
                'start_date.label',
                'end_date.label',
                'priority.label',
                `${data.priority}.label`,
                'duration.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    `*${resp['work_order.label']}*\n`,
                    `${resp['code.label']}: ${data.code}\n`,
                    `${resp['category.label']}: ${data.category.name}\n`,
                    `${resp['created_by.label']}: ${data.generated?.name + ' ' + data.generated?.lastname}\n`,
                    `${resp['start_date.label']}: ${data.started?.at}\n`,
                    `${resp['finalized.by']}: ${data.finalized?.name + ' ' + data.finalized?.lastname}\n`,
                    `${resp['end_date.label']}: ${data.finalized?.at}\n`,
                    `${resp['priority.label']}: ${resp[`${data.priority}.label`]}\n`,
                    `${resp['duration.label']}: ${
                        data.duration_finalized
                            ? this.InvianDurationPipe.transform(this.convertToSeconds(data.duration_finalized))
                            : ''
                    }\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }

    public convertToSeconds(value: string) {
        const tiempoDate = parse(value, 'HH:mm:ss', new Date());
        const horas = tiempoDate.getHours();
        const minutos = tiempoDate.getMinutes();
        const segundos = tiempoDate.getSeconds();

        return horas * 3600 + minutos * 60 + segundos;
    }
}
