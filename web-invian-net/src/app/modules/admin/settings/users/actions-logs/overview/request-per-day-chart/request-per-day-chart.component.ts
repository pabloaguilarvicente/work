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
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { eachDayOfInterval } from 'date-fns';
import { cloneDeep, groupBy, set } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'overview-request-per-day-chart',
    templateUrl: './request-per-day-chart.component.html',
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
    ],
})
export class RequestPerDayChartComponent implements OnDestroy {
    public resultlength = 0;
    public chartOptions: Partial<ChartOptions> = {};
    private originalSeries: any = {};
    public duration = '';
    private serviceParams: ServiceParams = {
        route: '',
        params: {},
    };

    // RANKING CONTROL
    public rankingControl: FormControl = new FormControl('most_active');
    public rankingSelectorConfig: SelectorConfig = {
        fieldConfig: { value: 'key', labels: 'label' },
        dataSource: [
            { key: 'most_active', label: 'summary_ranking.most_requests' },
            { key: 'least_active', label: 'summary_ranking.least_requests' },
            { key: 'all', label: 'summary_ranking.general' },
        ],
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private actionsLogService: ActionsLogService,
        private themeService: ThemeService
    ) {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'bar',
                height: 250,
                stacked: true,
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
            },
            dataLabels: {
                distributed: true,
                textAnchor: 'middle',
                style: {
                    fontSize: '14px',
                    fontWeight: 'bold',
                },
                enabled: true,
                dropShadow: {
                    enabled: false,
                    top: 1,
                    left: 1,
                    blur: 1,
                    color: '#000',
                    opacity: 0.45,
                },
            },
            legend: {
                horizontalAlign: 'center',
                position: 'left',
                inverseOrder: true,
                formatter: function (seriesName: string) {
                    return `${seriesName}`;
                },
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
                show: true,
            },
            stroke: {
                width: 0,
            },
            markers: {
                size: [0, 4],
                hover: {
                    size: 4,
                },
                strokeColors: ['#ffffff00'],
                strokeWidth: 0,
            },
            grid: {
                show: true,
            },
            yaxis: {
                show: false,
                tooltip: { enabled: false },
                labels: {
                    show: false,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                        fontSize: '12px',
                    },
                },
            },
            xaxis: {
                categories: [],
                tooltip: { enabled: false },
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    show: false,
                },
                crosshairs: {
                    show: false,
                },
                labels: {
                    show: true,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    datetimeFormatter: {
                        year: 'yyyy',
                        month: 'MMM yy',
                        day: 'dd MMM',
                        hour: 'HH:mm',
                    },
                },
            },
            title: {
                align: 'left',
            },
            subtitle: {
                align: 'left',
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
                x: {
                    format: 'MMM d, yyyy HH:mm:ss',
                    show: false,
                },
                theme: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
            plotOptions: {
                pie: {
                    donut: {
                        size: '44%', // Tamaño del anillo de donut (puedes ajustarlo según tus preferencias)
                        labels: {
                            show: true,
                            name: {
                                show: true,
                                offsetY: -5,
                            },
                            value: {
                                show: true,
                                offsetY: 10,
                                color: 'var(--fuse-text-secondary)',
                                formatter: function (val: any) {
                                    return val;
                                },
                            },
                            total: {
                                show: true,
                                label: 'TOTAL',
                                fontSize: '22px',
                                fontFamily: 'Helvetica, Arial, sans-serif',
                                fontWeight: 600,
                                color: 'var(--fuse-text-secondary)',
                                formatter: function (w: any) {
                                    return w.globals.seriesTotals.reduce((a: any, b: any) => {
                                        return a + b;
                                    }, 0);
                                },
                            },
                        },
                    },
                },
            },
        };
        this.originalSeries = cloneDeep(this.chartOptions);
        this.actionsLogService.filterChange$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters) => {
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', filters));

                this.duration = Duration.convertRangeToReadableTime(
                    this.actionsLogService.filters$.start!,
                    this.actionsLogService.filters$.end!,
                    1
                );

                this.getRequestGroupByUsersDays();
            },
        });
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params', this.actionsLogService.filters$));

        this.duration = Duration.convertRangeToReadableTime(
            this.actionsLogService.filters$.start!,
            this.actionsLogService.filters$.end!,
            1
        );
        this.getRequestGroupByUsersDays();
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

        const defaultParams: any = {
            fields: ['days', 'total', 'users_id', 'user.name', 'user.lastname'],
            sort: { total: sortDirection },
            ...this.serviceParams.params,
        };

        if (rankingType === 'all') {
            defaultParams.paginate = false;
        }

        return setParams(defaultParams, params);
    }

    private getRequestGroupByUsersDays(params?: QueryParams) {
        this.actionsLogService.getRequestGroupByUsersDays(this.getParams(params)).subscribe({
            next: (response) => {
                this.resultlength = response.data.length;

                const xaxis: string[] = [];

                const dates = eachDayOfInterval({
                    start: new Date(this.actionsLogService.filters$.start!),
                    end: new Date(this.actionsLogService.filters$.end!),
                });

                dates.forEach((date) => {
                    xaxis.push(Dates.format(date, DateFormat.DATE_04));
                });

                const series: any[] = [];

                const grouped = groupBy(response.data, 'users_id');

                // preservando el orden original de la respuesta del API
                const orderedUserIds = response.data.map((item) => item.users_id);

                for (const userId of orderedUserIds) {
                    const value = grouped[userId];

                    series.push({
                        name: value[0]?.user?.name + ' ' + value[0]?.user?.lastname,
                        data: dates.map((date) => {
                            const found = value.find(
                                (element) => element.days === Dates.format(date, DateFormat.DATE_01)
                            );

                            return found ? found.total : 0;
                        }),
                    });
                }

                const reversedSeries = [...series].reverse();

                let chartOptions = cloneDeep(this.originalSeries);
                chartOptions = set(chartOptions, 'series', reversedSeries);
                chartOptions = set(chartOptions, 'xaxis.categories', Array.from(xaxis));
                this.chartOptions = cloneDeep(chartOptions);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public acceptRanking(): void {
        this.getRequestGroupByUsersDays();
    }
}
