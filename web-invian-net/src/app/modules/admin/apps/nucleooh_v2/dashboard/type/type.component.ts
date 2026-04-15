import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { getContrastingColor } from '@invian/pipes/contrast-color/color.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { subMonths } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'opportunity-dashboard-type',
    templateUrl: './type.component.html',
    imports: [UpperCasePipe, MatIconModule, NgApexchartsModule, TranslateModule],
})
export class TypeComponent implements OnInit, OnChanges {
    @Input() rangeColumn = 'start_date';
    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subMonths(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    public resultLength = 0;
    public loading = true;
    public chartOptions!: ApexOptions;

    /**
     * Constructor
     */
    constructor(private opportunityDashboard: OpportunityDashboardService) {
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
            sort: { total: SortDirection.DESC },
            paginate: false,
        };
        this.opportunityDashboard.getOpportunityByType(params).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                const series = response.data.map((item) => item.total);
                set(this.chartOptions, 'series', series);
                set(
                    this.chartOptions,
                    'labels',
                    response.data.map((item) => item.name)
                );
                set(
                    this.chartOptions,
                    'colors',
                    response.data.map((item) => item.color)
                );

                set(
                    this.chartOptions,
                    'dataLabels.style.colors',
                    response.data.map((item) => getContrastingColor(item.color))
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
                type: 'donut',
                height: 350,
            },
            dataLabels: {
                enabled: true,
                offsetY: 0,
                dropShadow: {
                    enabled: false,
                },
            },
            stroke: {
                show: true,
                width: 2,
                colors: ['transparent'],
            },
            xaxis: {
                categories: [],
                position: 'bottom',
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
            },
            yaxis: {
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    show: false,
                },
                labels: {
                    show: false,
                    offsetX: -16,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
            },
            fill: {
                type: 'gradient',
                gradient: {
                    shade: 'light',
                    type: 'horizontal',
                    shadeIntensity: 0.25,
                    gradientToColors: undefined,
                    inverseColors: true,
                    opacityFrom: 1,
                    opacityTo: 1,
                    stops: [50, 0, 100, 100],
                },
            },
            legend: {
                width: 150,
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
            },
            responsive: [
                {
                    breakpoint: 640,
                    options: {
                        legend: {
                            position: 'bottom',
                        },
                    },
                },
            ],
        };
    }
}
