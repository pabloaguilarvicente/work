/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { NucleoohDashboardService } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { subYears } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'dashboard-type',
    templateUrl: './type.component.html',
    imports: [UpperCasePipe, MatTooltipModule, MatIconModule, TranslateModule, NgApexchartsModule],
})
export class TypeComponent implements OnChanges {
    @ViewChild('chart') chart!: ChartComponent;
    public chartOptions!: ApexOptions;

    public resultLength = 0;
    public loading = true;

    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    /**
     * Constructor
     */
    constructor(
        private nucleoohDashboardService: NucleoohDashboardService,
        private translateService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['rangeFilter']?.currentValue) {
            this.getRequestByType({
                ranges: this.rangeFilter,
            });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRequestByType(params?: any): void {
        this.loading = true;
        this.nucleoohDashboardService.getRequestByType(params).subscribe((response) => {
            const series = response.data.map((item) => item.total);
            const categories = response.data.map((item) => this.translateService.instant('requests.type.' + item.type));
            this.chartOptions = this.initChartOptions({
                series: series,
                labels: categories,
            });
            this.loading = false;
            this.resultLength = response.data.length;
        });
    }

    private initChartOptions(values: Record<string, any>): ApexOptions {
        const chartOptions: ApexOptions = {
            series: [],
            chart: {
                type: 'donut',
                height: 350,
                toolbar: { show: false },
            },
            dataLabels: {
                enabled: true,
                offsetY: 0,
                style: {
                    fontSize: '12px',
                    colors: ['var(--fuse-text-primary)'],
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
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
            },
            responsive: [
                {
                    breakpoint: undefined,
                    options: {},
                },
            ],
        };

        for (const [key, value] of Object.entries(values)) {
            set(chartOptions, key, value);
        }

        return cloneDeep(chartOptions);
    }
}
