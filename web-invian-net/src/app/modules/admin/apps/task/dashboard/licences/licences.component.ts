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
import { DashboardFilters, DashboardLicences } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, isEqual, merge, set } from 'lodash-es';
import { Subject, finalize, takeUntil } from 'rxjs';

@Component({
    selector: 'task-dashboard-licences',
    templateUrl: './licences.component.html',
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
export class LicencesComponent implements OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'licences', label: 'licence.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'licence.label', visible: true },
        },
        {
            header: { key: 'city', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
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
            header: { key: 'second_duration_total', label: 'duration.licence' },
            cell: 'second_duration_total',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'second_duration_average', label: 'average.licence' },
            cell: 'second_duration_average',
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

    public sort: Sort = { active: 'total_tasks', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'task/custom/licences',
        params: {
            contains: { fields: ['unit.name'] },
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
                if (filters.selectedTab !== 'faces_units') return;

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

    public onCopy(data: DashboardLicences): void {
        this.translateService
            .get([
                'licence.label',
                'name.label',
                'city.label',
                'tasks.label',
                'activities.label',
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
                    `*${resp['licence.label']}*\n`,
                    `${resp['name.label']}: ${data.unit.name}\n`,
                    `${resp['city.label']}: ${data.city.name}\n`,
                    `${resp['tasks.label']}: ${data.total_tasks}\n`,
                    `${resp['activities.label']}: ${data.total_activities}\n`,
                    `${resp['work_orders.label']}: ${data.total_orders}\n`,
                    `${resp['duration.label']}: ${this.InvianDurationPipe.transform(data.second_duration_total)}\n`,
                    `${resp['average.label']}: ${this.InvianDurationPipe.transform(data.second_duration_average)}\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }
}
