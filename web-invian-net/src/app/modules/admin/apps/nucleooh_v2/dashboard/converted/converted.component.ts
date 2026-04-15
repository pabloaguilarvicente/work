/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { getContrastingColor } from '@invian/pipes/contrast-color/color.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { OpportunityByCampaignConverted } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.model';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { subMonths } from 'date-fns';
import { merge } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'opportunity-dashboard-converted',
    templateUrl: './converted.component.html',
    imports: [UpperCasePipe, MatIconModule, NgApexchartsModule, TranslateModule],
})
export class ConvertedComponent implements OnInit, OnChanges {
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

    private computeData(data: OpportunityByCampaignConverted): any {
        if (!data) {
            return {};
        }

        if (data.converted > data.not_converted) {
            return {
                series: [data.converted, data.not_converted],
                labels: [
                    this.translateService.instant('converted.label'),
                    this.translateService.instant('converted.no'),
                ],
                colors: ['#00c875', '#cbd5e1'],
                dataLabels: {
                    style: {
                        colors: ['#00c875', '#cbd5e1'].map(getContrastingColor),
                    },
                },
            };
        }

        return {
            series: [data.not_converted, data.converted],
            labels: [this.translateService.instant('converted.no'), this.translateService.instant('converted.label')],
            colors: ['#cbd5e1', '#00c875'],
            dataLabels: {
                style: {
                    colors: ['#cbd5e1', '#00c875'].map(getContrastingColor),
                },
            },
        };
    }

    private loadData(): void {
        this.loading = true;

        const params = {
            range_column: this.rangeColumn,
            ranges: this.rangeFilter,
            paginate: false,
        };
        this.opportunityDashboard.getOpportunityByCampaignConverted(params).subscribe({
            next: (response) => {
                this.resultLength = response.data[0].total;

                const extraOptions = this.computeData(response.data[0]);

                this.chartOptions = merge({}, this.chartOptions, extraOptions);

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
    }
}
