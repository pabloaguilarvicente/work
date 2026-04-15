import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { computeBestPeriod } from '@invian/components/chart/chart.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { IncidenceSummary, IncidenceSummaryByDay } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { divideString } from '@shared/functions/divide-string';
import { QueryParams } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { subYears } from 'date-fns';
import { assign, cloneDeep, omit, set } from 'lodash-es';
import { ApexAxisChartSeries, ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'incidences-general',
    templateUrl: './incidences-general.component.html',
    imports: [TranslateModule, NgApexchartsModule, InvianNumbersPipe],
})
export class IncidencesGeneralComponent implements OnInit, OnDestroy {
    @ViewChild('chart') chart!: ChartComponent;

    private onDestroy = new Subject<void>();

    public chartOptions: ApexOptions = {};
    public incidencesCount: IncidenceSummary | null = null;

    public params: QueryParams = {
        ranges: {
            start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
            end: Dates.format(new Date(), DateFormat.DATE_01),
        },
        indicator: true,
    };

    /**
     * Constructor
     */
    constructor(
        private translateService: TranslateService,
        private incidencesService: IncidencesService,
        private themeService: ThemeService
    ) {
        this.translateService.onLangChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.onTranslationChange();
        });

        this.incidencesService.params$.pipe(takeUntil(this.onDestroy)).subscribe((params) => {
            if (params['tab'] !== 'graphs') return;

            assign(this.params, omit(params, 'tab'));

            this.getIncidencesCount();
            this.getIncidencesCountByDays();
        });
    }

    ngOnInit(): void {
        this.chartOptions = {
            chart: {
                height: 350,
                type: 'line',
                toolbar: { show: false },
            },
            colors: ['#26E7A5', '#269FFB'],
            dataLabels: {
                enabled: true,
                enabledOnSeries: [1],
            },
            grid: {
                borderColor: 'var(--fuse-border)',
            },

            legend: {
                show: false,
            },

            series: [
                {
                    name: 'finalized.label',
                    type: 'column',
                    data: [],
                },
                {
                    name: 'total.label',
                    type: 'line',
                    data: [],
                },
            ],
            states: {
                hover: {
                    filter: {
                        type: 'darken',
                        value: 0.75,
                    },
                },
            },
            stroke: {
                width: [0, 4],
            },
            tooltip: {
                followCursor: true,
                theme: 'dark',
            },
            xaxis: {
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    color: 'var(--fuse-border)',
                },
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
                tooltip: {
                    enabled: false,
                },
            },
            yaxis: {
                labels: {
                    offsetX: -16,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
                palette: 'palette1',
            },
        };

        this.getIncidencesCount();
        this.getIncidencesCountByDays();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private onTranslationChange(): void {
        const series = this.chartOptions.series as ApexAxisChartSeries;
        this.chart.updateOptions(
            {
                series: [
                    {
                        ...series[0],
                        name: this.translateService.instant('finalized.label'),
                    },
                    {
                        ...series[1],
                        name: this.translateService.instant('total.label'),
                    },
                ],
            },
            false,
            false
        );
    }

    private getIncidencesCount(): void {
        this.incidencesService.getIncidencesCount(this.params).subscribe({
            next: (response) => {
                this.incidencesCount = response.data[0];
            },
            error: () => {
                this.incidencesCount = null;
            },
        });
    }

    private getIncidencesCountByDays(): void {
        if (this.params['ranges'].start === null || this.params['ranges'].end === null) return;

        const period = computeBestPeriod(this.params['ranges'].start, this.params['ranges'].end);

        set(this.params, 'period', period);

        this.incidencesService.getIncidencesCountByDays(this.params).subscribe({
            next: (response) => {
                const options = cloneDeep(this.chartOptions);

                set(
                    options,
                    'series[0].data',
                    response.data.map((item) => item.finalized)
                );

                set(
                    options,
                    'series[1].data',
                    response.data.map((item) => item.total)
                );

                set(options, 'series[0].name', this.translateService.instant('finalized.label'));
                set(options, 'series[1].name', this.translateService.instant('total.label'));

                set(options, 'labels', this.computeLabels(response.data, period));

                this.chartOptions = options;
            },
            error: () => {
                this.chartOptions = cloneDeep(set(this.chartOptions, 'series[0].data', []));
                this.chartOptions = cloneDeep(set(this.chartOptions, 'series[1].data', []));
            },
        });
    }

    private computeLabels(incidencesSummary: IncidenceSummaryByDay[], period: 'day' | 'week' | 'month'): string[][] {
        if (period === 'day') {
            return incidencesSummary
                .map((item) => item.date)
                .map((item) => Dates.format(item + DateFormat.START_HOUR, DateFormat.DATE_03).split(','));
        }
        if (period === 'week') {
            return incidencesSummary.map((item) => {
                return divideString(
                    Dates.formatRange({
                        start: new Date(item.start + DateFormat.START_HOUR),
                        end: new Date(item.end + DateFormat.END_HOUR),
                    })
                );
            });
        }

        if (period === 'month') {
            return incidencesSummary.map((item) => {
                return Dates.format(item.start + DateFormat.START_HOUR, DateFormat.DATE_07).split(' ');
            });
        }

        return [];
    }
}
