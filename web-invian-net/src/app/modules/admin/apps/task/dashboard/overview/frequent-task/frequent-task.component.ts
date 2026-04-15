/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgStyle, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { DashboardFilters } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, groupBy, isEqual, map, maxBy, merge, sumBy } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-frequent-task',
    templateUrl: './frequent-task.component.html',
    imports: [
        NgStyle,
        TranslateModule,
        NgApexchartsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        LowerCasePipe,
        UpperCasePipe,
        FuseAlertComponent,
    ],
})
export class FrequentTaskComponent implements OnInit, OnDestroy {
    public resultLength = 0;
    public tasksList: any[] = [];

    private params: QueryParams = {
        type_licences: 'unit',
        ranges: {
            start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        } as DateRange<string>,
        unit_types: null,
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(private taskDashboardService: TaskDashboardService) {
        this.taskDashboardService.filters$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters: DashboardFilters) => {
                if (filters.selectedTab !== 'overview') return;

                const newParams = merge(cloneDeep(this.params), filters.params);

                if (isEqual(this.params, newParams)) return;

                this.params = newParams;

                this.getListTopUsers(newParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getListTopUsers(this.params);
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultparams = {
            fields: ['id', 'name', 'total_activities'],
            sort: { total_activities: SortDirection.DESC },
            offset: 1,
            limit: 5,
        };

        return setParams(defaultparams, params);
    }

    private getListTopUsers(params?: QueryParams) {
        this.taskDashboardService.getListTasks(this.getParams(params)).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;

                if (response.data.length) {
                    const groupedData = groupBy(response.data, 'id');
                    const total_activities = sumBy(response.data, 'total_activities');
                    const result = map(groupedData, (group) => maxBy(group, 'total_activities'));
                    const maxTotalActivities = maxBy(result, 'total_activities').total_activities;

                    const sortedResult = result
                        .map((item) => ({
                            ...item,
                            width:
                                (item.total_activities / maxTotalActivities) * 100 < 30
                                    ? 30
                                    : (item.total_activities / maxTotalActivities) * 100,

                            percent: ((item.total_activities * 100) / total_activities).toFixed(2),
                        }))
                        .sort((a, b) => b.total_activities - a.total_activities);

                    this.tasksList = [...sortedResult.slice(0, 5)];
                } else {
                    this.tasksList = [];
                }
            },
        });
    }
}
