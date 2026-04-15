/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { divideString } from '@shared/functions/divide-string';
import { ThemeService } from '@shared/services/theme.service';
import { addQuarters, addWeeks, endOfDay, isSameYear, startOfDay, subMonths } from 'date-fns';
import { cloneDeep, isArray, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'opportunity-dashboard-periods',
    templateUrl: './periods.component.html',
    imports: [
        UpperCasePipe,
        MatIconModule,
        NgApexchartsModule,
        TranslateModule,
        MatTooltipModule,
        InvianFilterSimpleMenusComponent,
    ],
})
export class PeriodsComponent implements OnInit, OnChanges {
    @Input() rangeColumn = 'start_date';
    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subMonths(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    public resultLength = 0;
    public loading = true;
    public chartOptions!: ApexOptions;
    public formControl: FormControl = new FormControl<'week' | 'month' | 'quarter'>('week');
    public periodSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'label',
        },
        dataSource: [
            { key: 'week', label: 'time_system.week' },
            { key: 'month', label: 'time_system.month' },
            { key: 'quarter', label: 'time_system.quarter' },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private opportunityDashboard: OpportunityDashboardService,
        private translateService: TranslateService,
        private themeService: ThemeService
    ) {}

    ngOnInit(): void {
        this.initChartOptions();
        this.loadData(this.formControl.value);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (
            (changes['rangeFilter']?.currentValue && !changes['rangeFilter'].firstChange) ||
            (changes['rangeColumn']?.currentValue && !changes['rangeColumn'].firstChange)
        ) {
            this.loadData(this.formControl.value);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private loadData(period: 'week' | 'month' | 'quarter'): void {
        this.loading = true;

        const params = {
            range_column: this.rangeColumn,
            ranges: this.rangeFilter,
            period: period,
            paginate: false,
        };
        this.opportunityDashboard.getOpportunityByTimeRange(params).subscribe({
            next: (response) => {
                this.resultLength = response.data.length;
                set(
                    this.chartOptions,
                    'series[0].data',
                    response.data.map((item) => item.total)
                );
                set(
                    this.chartOptions,
                    'xaxis.categories',
                    response.data.map((item) => item.start_date)
                );
                this.chartOptions = cloneDeep(this.chartOptions);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private formatXValue(value: any): string | string[] {
        const start = startOfDay(new Date(value));

        switch (this.formControl.value) {
            case 'month':
                return divideString(Dates.format(start, DateFormat.DATE_07), ' ');
            case 'quarter': {
                const end = endOfDay(addQuarters(start, 1));

                const startFormatted = Dates.format(start, isSameYear(start, end) ? 'MMMM' : 'MMMM yyyy');

                return divideString(`${startFormatted} - ${Dates.format(end, 'MMMM yyyy')}`, '-');
            }

            case 'week': {
                const end = endOfDay(addWeeks(start, 1));
                return divideString(
                    Dates.formatRange(
                        {
                            start,
                            end,
                        },
                        true
                    )
                );
            }

            default:
                return value;
        }
    }

    private initChartOptions(): void {
        this.chartOptions = {
            series: [
                {
                    name: this.translateService.instant('total.label'),
                    data: [],
                },
            ],
            chart: {
                type: 'bar',
                height: 350,
                toolbar: {
                    show: false,
                },
                stacked: true,
                stackType: 'normal',
            },
            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: '55%',
                    dataLabels: {
                        position: 'top',
                        total: {
                            enabled: true,
                            offsetX: 0,
                            style: {
                                fontSize: '12px',
                                fontWeight: 400,
                                color: 'var(--fuse-text-secondary)',
                            },
                        },
                        hideOverflowingLabels: true,
                    },
                },
            },
            dataLabels: {
                enabled: false,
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
                    formatter: (value) => {
                        return this.formatXValue(value);
                    },
                    rotateAlways: false,
                    rotate: 0,
                    hideOverlappingLabels: true,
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
                x: {
                    formatter: (val) => {
                        const formatted = this.formatXValue(val.toString());

                        if (!isArray(formatted)) {
                            return formatted;
                        } else {
                            return formatted.join('');
                        }
                    },
                },
                y: {
                    formatter: (val: any) => {
                        const instant = val === 1 ? 'opportunity.label' : 'opportunities.label';
                        return val + ' ' + this.translateService.instant(instant);
                    },
                },
                shared: true,
                intersect: false,
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
                palette: 'palette1',
            },
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public accept(): void {
        // Obtenemos el valor actual del control y lanzamos la carga
        const periodValue = this.formControl.value;
        this.loadData(periodValue);
    }
}
