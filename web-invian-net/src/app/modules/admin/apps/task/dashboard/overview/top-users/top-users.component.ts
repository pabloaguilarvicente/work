/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgStyle, UpperCasePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianUserComponent } from '@invian/components/user/user.component';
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
    selector: 'overview-top-users',
    templateUrl: './top-users.component.html',
    imports: [
        TranslateModule,
        NgApexchartsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        LowerCasePipe,
        UpperCasePipe,
        FuseAlertComponent,
        InvianUserComponent,
        NgStyle,
    ],
})
export class TopUsersComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    private params: QueryParams = {
        type_licences: 'unit',
        ranges: {
            start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        } as DateRange<string>,
        unit_types: null,
    };

    public resultLength = 0;
    public listUsers: any[] = [];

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
            ...params,
            paginate: false,
        };
        return setParams(defaultparams, {
            sort: {
                total_orders: SortDirection.DESC,
            },
        });
    }

    private getListTopUsers(params?: QueryParams) {
        this.taskDashboardService.getListTopUsers(this.getParams(params)).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                if (response.data.length) {
                    const groupedData = groupBy(response.data, 'id');
                    const result = map(groupedData, (group) => maxBy(group, 'total_orders'));
                    const total_orders = sumBy(response.data, 'total_orders');
                    const maxTotalOrders = maxBy(result, 'total_orders').total_orders;

                    const sortedResult = result
                        .map((item) => ({
                            ...item,
                            width:
                                (item.total_orders / maxTotalOrders) * 100 < 30
                                    ? 30
                                    : (item.total_orders / maxTotalOrders) * 100,
                            percent: ((item.total_orders * 100) / total_orders).toFixed(2),
                        }))
                        .sort((a, b) => b.total_orders - a.total_orders);

                    this.listUsers = [...sortedResult.slice(0, 5)];
                } else {
                    this.listUsers = [];
                }
            },
        });
    }
}
