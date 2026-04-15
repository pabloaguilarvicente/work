/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, map, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-request-per-user-chart',
    templateUrl: './request-per-user-chart.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        UpperCasePipe,
        NgApexchartsModule,
        FuseAlertComponent,
        InvianFilterSimpleMenusComponent,
        InvianMediaFilesComponent,
    ],
})
export class RequestPerUserChartComponent implements OnDestroy {
    public resultlength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    public chartData: any[] = [];

    private serviceParams: ServiceParams = {
        route: '',
        params: {},
    };

    // RANKING CONTROL
    public rankingControl: FormControl = new FormControl('most_active');

    public rankingSelectorConfig: SelectorConfig = {
        fieldConfig: { value: 'key', labels: 'label' },
        dataSource: [
            { key: 'most_active', label: 'summary_ranking.most_active' },
            { key: 'least_active', label: 'summary_ranking.least_active' },
            { key: 'all', label: 'summary_ranking.general' },
        ],
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private actionsLogService: ActionsLogService,
        private themeService: ThemeService,
        private translateService: TranslateService
    ) {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'bar',
                height: 350,
                animations: {
                    enabled: true,
                    easing: 'linear',
                    speed: 800,
                    animateGradually: {
                        enabled: true,
                        delay: 150,
                    },
                    dynamicAnimation: {
                        enabled: true,
                        speed: 350,
                    },
                },
                toolbar: {
                    show: false,
                },
                parentHeightOffset: 0,
                stacked: false,
                sparkline: { enabled: false },
            },
            colors: ['#008FFB', '#00E396', '#FEB019', '#FF4560', '#775DD0', '#546E7A', '#26a69a', '#D10CE8'],
            plotOptions: {
                bar: {
                    distributed: true,
                    horizontal: false,
                    columnWidth: '50%',
                    dataLabels: {
                        position: 'top',
                        hideOverflowingLabels: false,
                    },
                },
            },
            dataLabels: {
                enabled: true,
                offsetY: -20,
                style: {
                    fontSize: '12px',
                    colors: ['var(--fuse-text-secondary)'],
                },
            },
            stroke: {
                width: 0,
            },
            legend: {
                show: false,
            },
            grid: {
                show: true,
                padding: {
                    left: 0,
                    right: 0,
                },
            },
            yaxis: {
                show: false,
            },
            xaxis: {
                categories: [],
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    rotateAlways: false,
                    rotate: 0,
                    trim: true,
                },
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    show: false,
                },
                crosshairs: {
                    show: false,
                },
            },
            tooltip: {
                intersect: false,
                inverseOrder: false,
                shared: true,
                followCursor: true,
                fillSeriesColor: false,
                marker: {
                    show: true,
                },
                onDatasetHover: {
                    highlightDataSeries: false,
                },
                y: {
                    formatter: function (value: any) {
                        return value;
                    },
                },
                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };

        this.actionsLogService.filterChange$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters) => {
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', filters));
                this.getRequestsByUsers();
            },
        });
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params', this.actionsLogService.filters$));
        this.getRequestsByUsers();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const rankingType = this.rankingControl.value;

        const sortDirection = rankingType === 'least_active' ? SortDirection.ASC : SortDirection.DESC;

        const defaultParams: QueryParams = {
            fields: [],
            sort: { total: sortDirection },
            ...this.serviceParams.params,
        };

        if (rankingType === 'all') {
            defaultParams.paginate = false;
        }

        return setParams(defaultParams, params);
    }

    private getRequestsByUsers(params?: QueryParams) {
        this.actionsLogService.getRequestsByUsers(this.getParams(params)).subscribe({
            next: (response) => {
                this.translateService.get(['petitions.label']).subscribe((resp: Record<string, string>) => {
                    const data = response.data;

                    this.resultlength = data.length;
                    this.chartData = data;

                    const series = [
                        {
                            name: resp['petitions.label'],
                            data: map(data, 'total'),
                        },
                    ];

                    const categories = map(data, ({ user }) => [user?.name, user?.lastname]);

                    set(this.chartOptions, 'series', series);
                    set(this.chartOptions, 'xaxis.categories', categories);

                    this.chartOptions = cloneDeep(this.chartOptions);
                });
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public acceptRanking(): void {
        this.getRequestsByUsers();
    }
}
