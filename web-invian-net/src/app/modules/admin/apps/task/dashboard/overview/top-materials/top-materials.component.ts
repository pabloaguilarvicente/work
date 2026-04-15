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
    selector: 'overview-top-materials',
    templateUrl: './top-materials.component.html',
    imports: [
        TranslateModule,
        NgApexchartsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        LowerCasePipe,
        UpperCasePipe,
        FuseAlertComponent,
        NgStyle,
    ],
})
export class TopMaterialsComponent implements OnInit, OnDestroy {
    public resultLength = 0;
    public MaterialsList: any[] = [];

    private params: QueryParams = {
        type_licences: 'unit',
        ranges: {
            start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        } as DateRange<string>,
        unit_types: null,
    };

    private onDestroy = new Subject<void>();

    constructor(private taskDashboardService: TaskDashboardService) {
        this.taskDashboardService.filters$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters: DashboardFilters) => {
                if (filters.selectedTab !== 'overview') return;

                const newParams = merge(cloneDeep(this.params), filters.params);

                if (isEqual(this.params, newParams)) return;

                this.params = newParams;

                this.getListMaterials(newParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getListMaterials(this.params);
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
                total_tasks: SortDirection.DESC,
            },
        });
    }

    private getListMaterials(params?: QueryParams) {
        this.taskDashboardService.getListMaterials(this.getParams(params)).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                if (response.data.length) {
                    const groupedData = groupBy(response.data, 'id');
                    const total_materials = sumBy(response.data, 'total');
                    const result = map(groupedData, (group) => maxBy(group, 'total'));
                    const maxTotalMaterial = maxBy(result, 'total').total;

                    const sortedResult = result
                        .map((item) => ({
                            ...item,
                            width:
                                (item.total / maxTotalMaterial) * 100 < 30 ? 30 : (item.total / maxTotalMaterial) * 100,
                            percent: ((item.total * 100) / total_materials).toFixed(2),
                        }))
                        .sort((a, b) => b.total - a.total);

                    this.MaterialsList = [...sortedResult.slice(0, 5)];
                } else {
                    this.MaterialsList = [];
                }
            },
        });
    }
}
