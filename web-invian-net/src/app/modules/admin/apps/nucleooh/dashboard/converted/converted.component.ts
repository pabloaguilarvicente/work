/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { NucleoohDashboardService } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams } from '@shared/models/query-params';
import { subYears } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'dashboard-converted',
    templateUrl: 'converted.component.html',
    imports: [UpperCasePipe, MatIconModule, TranslateModule, NgApexchartsModule],
})
export class ConvertedComponent implements OnChanges {
    @ViewChild('chart') chart!: ChartComponent;
    public chartOptions!: ApexOptions;

    public resultLength = 0;
    public loading = true;

    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    constructor(
        private nucleoohDashboardService: NucleoohDashboardService,
        private translateService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['rangeFilter']?.currentValue) {
            this.getRequestByCampaignConverted({
                ranges: this.rangeFilter,
            });
        }
    }

    private getRequestByCampaignConverted(params?: QueryParams): void {
        this.loading = true;
        this.nucleoohDashboardService.getRequestByCampaignConverted(params).subscribe((response) => {
            const series = [response.data[0].converted, response.data[0].not_converted];
            const categories = [
                this.translateService.instant('converted.label'),
                this.translateService.instant('converted.no'),
            ];

            this.chartOptions = this.initChartOptions({
                series: series,
                labels: categories,
            });
            this.loading = false;
            this.resultLength = response.data.length;
        });
    }

    initChartOptions(values: Record<string, any>): ApexOptions {
        const chartOptions: ApexOptions = {
            series: [
                {
                    name: '',
                    data: [],
                },
            ],
            chart: {
                type: 'donut',
                height: 350,
                toolbar: { show: false },
            },
            plotOptions: {
                bar: {
                    horizontal: true,
                    columnWidth: '55%',
                    borderRadius: 5,
                    dataLabels: {
                        position: 'top',
                    },
                },
            },
            dataLabels: {
                enabled: true,
                offsetY: -20,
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
        };

        for (const [key, value] of Object.entries(values)) {
            set(chartOptions, key, value);
        }

        return cloneDeep(chartOptions);
    }
}
