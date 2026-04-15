/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { NucleoohDashboardService } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.service';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import { subYears } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'dashboard-closure-reason',
    templateUrl: 'closure-reason.component.html',
    imports: [UpperCasePipe, MatIconModule, TranslateModule, NgApexchartsModule],
})
export class ClosureReasonComponent implements OnChanges {
    @ViewChild('chart') chart!: ChartComponent;
    public chartOptions!: ApexOptions;

    public loading = true;
    public resultLength = 0;

    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    constructor(
        private nucleoohDashboardService: NucleoohDashboardService,
        private themeService: ThemeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['rangeFilter']?.currentValue) {
            this.getRequestByClosure({
                ranges: this.rangeFilter,
            });
        }
    }

    private getRequestByClosure(params?: any): void {
        this.loading = true;
        this.nucleoohDashboardService.getRequestByClosure(params).subscribe((response) => {
            this.resultLength = response.data.length;
            const series = response.data.map((item) => item.total);
            const categories = response.data.map((item) => item.name.split(' '));
            this.chartOptions = this.initChartOptions({
                'series[0].data': series,
                'xaxis.categories': categories,
            });
            this.loading = false;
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
                type: 'bar',
                height: 350,
                toolbar: { show: false },
            },
            plotOptions: {
                bar: {
                    horizontal: false,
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
                    colors: ['var(--fuse-text-secondary)'],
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
            tooltip: {
                theme: 'dark',
                y: {
                    formatter: (val: any) => {
                        return Math.round(val).toString();
                    },
                },
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
                palette: 'palette1',
            },
        };

        for (const [key, value] of Object.entries(values)) {
            set(chartOptions, key, value);
        }

        return cloneDeep(chartOptions);
    }
}
