/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { getMaxValueByType } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.helper';
import { CpmPerDayDialogData } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import { CpmPerDayDialogService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.service';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import { differenceInDays, eachDayOfInterval, format, isPast, isSameYear } from 'date-fns';
import { cloneDeep, isUndefined, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'app-cpm-per-day-dialog',
    templateUrl: './cpm-per-day-dialog.component.html',
    imports: [
        InvianProgressDateComponent,
        TranslateModule,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        NgApexchartsModule,
    ],
})
export class CpmPerDayDialogComponent implements OnInit {
    /**
     * Chart options
     */
    public chartOptions!: ApexOptions;

    public loading = true;

    private cpmPerDayDialog = inject(CpmPerDayDialogService);

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: CpmPerDayDialogData,
        private router: Router,
        private themeService: ThemeService,
        private translationService: TranslateService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.cpmPerDayDialog.init(this.data);
        this.initChart();
        this.loading = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getBasicOptions(daysLength: number): ApexOptions {
        return {
            series: [
                {
                    name: 'CPM',
                    data: [],
                },
            ],
            chart: {
                height: 350,
                type: 'bar',
                stackType: 'normal',
                stacked: true,
                zoom: {
                    enabled: false,
                },
            },
            plotOptions: {
                bar: {
                    dataLabels: {
                        position: 'center',
                    },
                },
            },
            dataLabels: {
                enabled: daysLength < 25,
                formatter: (_, opts) => {
                    const series = opts.w.config.series.map((s: any) => s.data);

                    if (opts.seriesIndex === this.cpmPerDayDialog.seriesIndex['empty']) {
                        return '';
                    }

                    const value = Number(series[opts.seriesIndex][opts.dataPointIndex]);

                    if (this.data.saleType === FaceSaleType.SLOT) {
                        return Numbers.format(value);
                    }

                    if (this.data.saleType === FaceSaleType.SCREEN_PERCENTAGE) {
                        return Numbers.computePercentage(value, 100, 2);
                    }

                    return Numbers.format(Math.round(value));
                },
                style: {
                    fontSize: '12px',
                    colors: ['#304758'],
                },
            },
            xaxis: {
                categories: [],
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    hideOverlappingLabels: true,
                    rotateAlways: false,
                    rotate: 0,
                    formatter: (value: string) => {
                        if (!isSameYear(new Date(value), new Date())) {
                            return Dates.format(new Date(value), DateFormat.DATE_03);
                        }

                        return Dates.format(new Date(value), DateFormat.DATE_04);
                    },
                },
            },
            yaxis: {
                show: true,
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    formatter: (val) => {
                        if (this.data.saleType === FaceSaleType.SCREEN_PERCENTAGE) {
                            return val.toFixed(2) + '%';
                        }
                        return Numbers.format(Math.round(val));
                    },
                },
            },
            legend: {
                position: 'top',
                show: true,
                offsetX: 0,
                offsetY: 0,
                onItemClick: {
                    toggleDataSeries: true,
                },
                formatter: (seriesName: string) => {
                    if (seriesName !== '') {
                        return seriesName;
                    }
                    return '';
                },
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
                // customLegendItems: [
                //     this.translationService.instant('requested.label'),
                //     this.translationService.instant('occupied.label'),
                //     this.translationService.instant('availability.label'),
                //     this.translationService.instant('error.label'),
                // ],
            },
            annotations: {
                xaxis: [],
            },
            tooltip: {
                theme: 'dark',
                enabled: true,
                shared: true,
                followCursor: true,
                intersect: false,
                onDatasetHover: {
                    highlightDataSeries: true,
                },
                custom: this.customTooltip.bind(this),
            },
            grid: {
                row: {
                    colors: ['#f3f3f3', 'transparent'],
                    opacity: 0.5,
                },
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };
    }

    private initChart(): void {
        const daysLength = differenceInDays(
            new Date(this.data.finish_date + DateFormat.END_HOUR),
            new Date(this.data.start_date + DateFormat.START_HOUR)
        );

        const chartOptions: ApexOptions = this.getBasicOptions(daysLength);

        const eachDay = eachDayOfInterval({
            start: new Date(this.data.start_date + DateFormat.START_HOUR),
            end: new Date(this.data.finish_date + DateFormat.END_HOUR),
        });

        // Add categories
        const xaxis: string[] = eachDay.map((date) => date.toISOString());
        set(chartOptions, 'xaxis.categories', xaxis);

        // Add annotations
        if (daysLength <= 90) {
            set(chartOptions, 'annotations.xaxis', this.getAnnotations(xaxis));
        }

        // Add y max
        set(chartOptions, 'yaxis.max', getMaxValueByType(this.data.saleType, this.data.distribution.face.setting));

        set(chartOptions, 'series', this.cpmPerDayDialog.computeChartSeries(eachDay));
        this.chartOptions = cloneDeep(chartOptions);
    }

    private customTooltip({ series, seriesIndex, dataPointIndex, w }: any): string {
        let textHtml = '';
        let total = 0;

        const xaxisLabel = Dates.format(new Date(w.config.xaxis.categories[dataPointIndex]), DateFormat.DATE_08);

        let unit = '';
        switch (this.data.saleType) {
            case FaceSaleType.REPRODUCTION:
                unit = this.translationService.instant('reproductions.label');
                break;
            case FaceSaleType.IMPRESSION:
                unit = this.translationService.instant('impression.label');
                break;
            case FaceSaleType.SCREEN_PERCENTAGE:
                unit = '%';
                break;
        }
        const hasError = series[this.cpmPerDayDialog.seriesIndex['error']][dataPointIndex] > 0;
        // Is the error series
        if (seriesIndex === this.cpmPerDayDialog.seriesIndex['error']) {
            const value = parseFloat(series[this.cpmPerDayDialog.seriesIndex['error']][dataPointIndex]).toFixed(2);
            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel} </p>
                </div>
               <div class="w-full flex flex-col px-2 py-3 gap-2">
                    <p class="text-md font-medium text-error-300"><p class="text-md font-medium text-error-300">
                    ${this.translationService.instant('requested.availability', {
                        value: (unit === '%' ? value : Numbers.format(value)) + ' ' + unit,
                    })}
                    </p>
               </div>
            </div>`;
        }

        for (let i = series.length - 1; i >= 0; i--) {
            if (isUndefined(w.config.series[i].name) || i === this.cpmPerDayDialog.seriesIndex['empty']) {
                continue;
            }

            if (i === this.cpmPerDayDialog.seriesIndex['error']) {
                total -= Math.round(series[i][dataPointIndex]);
                continue;
            }

            total += Math.round(series[i][dataPointIndex]);
        }

        for (let i = series.length - 1; i >= 0; i--) {
            if (isUndefined(w.config.series[i].name) || i === this.cpmPerDayDialog.seriesIndex['empty']) {
                continue;
            }

            if ((i === this.cpmPerDayDialog.seriesIndex['error'] && !hasError) || total === 0) continue;
            const dateD = new Date(w.config.xaxis.categories[dataPointIndex]);

            if (i === this.cpmPerDayDialog.seriesIndex['past_available'] && !isPast(dateD)) continue;

            const name: string = w.config.series[i].name;

            const value = Numbers.format(Math.round(series[i][dataPointIndex]));

            const percentage = Numbers.computePercentage(series[i][dataPointIndex], total, 2);

            if (this.data.saleType === FaceSaleType.SCREEN_PERCENTAGE) {
                if (seriesIndex === i) {
                    textHtml += `<p class="text-md font-medium">${name}: ${percentage}</p>`;
                } else {
                    textHtml += `<p class="text-md text-slate-400  font-medium">${name}: ${percentage} </p>`;
                }
                continue;
            }

            if (seriesIndex === i) {
                textHtml += `<p class="text-md font-medium">${name}: ${value} (${percentage}) ${unit}</p>`;
            } else {
                textHtml += `<p class="text-md text-slate-400  font-medium">${name}: ${value} (${percentage}) ${unit} </p>`;
            }
        }

        textHtml =
            `<p class="text-md font-medium">${this.translationService.instant('total.label')}: ${
                this.data.saleType === FaceSaleType.SCREEN_PERCENTAGE ? 100 : Numbers.format(total)
            } ${unit}</p>` + textHtml;

        if (textHtml.length > 0) {
            textHtml = `<div class="w-full flex flex-col px-2 py-3 gap-2">${textHtml}</div>`;
        }

        return `
        <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
            <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                <p class="text-base font-medium">${xaxisLabel} </p>
            </div>
           ${textHtml}
        </div>`;
    }

    private getAnnotations(categories: string[]) {
        const blueprint = {
            x: 'Ago 8',
            borderColor: 'transparent',
            strokeDashArray: 0,
            label: {
                text: 'X',
                style: {
                    color: 'var(--fuse-text-secondary)',
                    background: 'transparent',
                    fontSize: '14px',
                },
                borderColor: 'transparent',
                borderRadius: 0,
                borderWidth: 0,
                orientation: 'horizontal',
                offsetY: -10,
            },
        };

        const dates: Date[] = eachDayOfInterval({
            start: new Date(this.data.start_date + DateFormat.START_HOUR),
            end: new Date(this.data.finish_date + DateFormat.END_HOUR),
        });

        if (dates.length > 25) {
            set(blueprint, 'label.style.fontSize', '12px');
        }

        return categories.map((category, index) => {
            const blueprintCopy = cloneDeep(blueprint);
            const weekday = format(dates[index], 'EEEE');

            set(blueprintCopy, 'x', category);
            set(
                blueprintCopy,
                'label.text',
                this.translationService.instant(`time_system.weekdays_abbr.${weekday.toLowerCase()}`)
            );
            return blueprintCopy;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * View details in new route
     */
    public viewDetails(): void {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['/cms/availability'], {
                queryParams: {
                    startDate: this.data.start_date,
                    endDate: this.data.finish_date,
                    faceId: this.data.distribution.face.id,
                },
            })
        );
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}
