import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'opportunity-dashboard-average-approval',
    templateUrl: './average-approval.component.html',
    imports: [
        UpperCasePipe,
        MatIconModule,
        MatTooltipModule,
        NgApexchartsModule,
        TranslateModule,
        InvianFilterSimpleMenusComponent,
    ],
})
export class AverageApprovalComponent implements OnInit, OnChanges {
    @Input() rangeColumn = 'start_date';
    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subMonths(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    public resultLength = 0;
    public loading = true;
    public chartOptions!: ApexOptions;
    public opportunityTypeControl = new FormControl<number | null>(null);
    public opportunityTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'nucleooh/v2/opportunity_types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private opportunityDashboard: OpportunityDashboardService,
        private translateService: TranslateService
    ) {
        this.initChartOptions();
    }

    ngOnInit(): void {
        this.loadData();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (
            (changes['rangeFilter']?.currentValue && !changes['rangeFilter'].firstChange) ||
            (changes['rangeColumn']?.currentValue && !changes['rangeColumn'].firstChange)
        ) {
            this.loadData();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private loadData(): void {
        this.loading = true;

        const params = {
            range_column: this.rangeColumn,
            ranges: this.rangeFilter,
            sort: { average_duration: SortDirection.DESC },
            paginate: false,
            opportunity_types: this.opportunityTypeControl.value,
        };
        this.opportunityDashboard.getAverageApprovalTime(params).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                const series = response.data.map((item) => item.average_duration);

                const SECONDS_IN_A_DAY = 86400;
                const maxValue = series.length > 0 ? Math.max(...series) : 0;
                const minValue = series.length > 0 ? Math.min(...series.filter((v) => v > 0)) : 1;
                const hasDays = maxValue >= SECONDS_IN_A_DAY;
                const hasSmallValues = series.some((v) => v > 0 && v < SECONDS_IN_A_DAY / 2);
                const isMixed = hasDays && hasSmallValues;
                const useLogarithmic = isMixed || maxValue < SECONDS_IN_A_DAY;

                set(this.chartOptions, 'yaxis.logarithmic', useLogarithmic);

                if (useLogarithmic) {
                    set(this.chartOptions, 'yaxis.min', Math.min(minValue, 10));
                    set(this.chartOptions, 'yaxis.forceNiceScale', false);
                    set(this.chartOptions, 'yaxis.tickAmount', 8);
                } else {
                    set(this.chartOptions, 'yaxis.min', 0);
                    set(this.chartOptions, 'yaxis.forceNiceScale', true);
                    set(this.chartOptions, 'yaxis.tickAmount', 6);
                }

                set(this.chartOptions, 'series', [
                    {
                        name: this.translateService.instant('duration.label'),
                        data: series,
                    },
                ]);
                set(
                    this.chartOptions,
                    'xaxis.categories',
                    response.data.map((item) => item.name)
                );
                this.chartOptions = cloneDeep(this.chartOptions);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private initChartOptions(): void {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'bar',
                height: 500,
                toolbar: { show: false },
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '60%',
                    distributed: true,
                    dataLabels: {
                        orientation: 'vertical',
                        position: 'center',
                    },
                },
            },
            dataLabels: {
                enabled: true,
                formatter: (_, { seriesIndex, dataPointIndex, w }) => {
                    const realValue = w.config.series[seriesIndex].data[dataPointIndex];
                    if (!realValue && realValue !== 0) return '';

                    return Duration.convertSecondsToReadableTime(realValue, {
                        format: 'long',
                        formatAmount: 1,
                    });
                },
                style: {
                    fontSize: '10px',
                    colors: ['#fff'],
                },
            },
            xaxis: {
                categories: [],
                labels: { show: false },
            },
            yaxis: {
                labels: {
                    style: { colors: 'var(--fuse-text-secondary)' },
                    formatter: (val: number) => {
                        if (val <= 0) return '0s';
                        if (val < 3600)
                            return Duration.convertSecondsToReadableTime(val, { format: 'long', formatAmount: 1 }); // minutos 3600 = 1h
                        if (val < 86400)
                            return Duration.convertSecondsToReadableTime(val, { format: 'long', formatAmount: 1 }); // horas 86400 = 24h

                        return Duration.convertSecondsToReadableTime(val, {
                            format: 'long',
                            formatAmount: 1,
                        });
                    },
                },
            },
            tooltip: {
                theme: 'dark',
                y: {
                    formatter: (val: number) => {
                        return Duration.convertSecondsToReadableTime(val, { format: 'long' });
                    },
                },
            },
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public accept(): void {
        this.loadData();
    }
}
