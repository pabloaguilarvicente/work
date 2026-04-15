/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { FaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { NucAvailabilityService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/nuc-availability.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import {
    addDays,
    addMonths,
    addSeconds,
    eachDayOfInterval,
    endOfDay,
    format,
    isBefore,
    isSameYear,
    startOfDay,
} from 'date-fns';
import { cloneDeep, debounce, isUndefined, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

export interface AvailabilityChartData {
    availability: FaceAvailability[];
    endDate: string;
    face: Face;
    faceSaleType: FaceSaleType;
    startDate: string;
    tag?: string;
    module: PlatformRole;
    redirectId?: number;
}
@Component({
    selector: 'app-availability-chart',
    templateUrl: './availability-chart.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatIconModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        TranslateModule,
        NgApexchartsModule,
        FuseAlertComponent,
        MatButtonModule,
    ],
})
export class InvianAvailabilityChartDialogComponent implements OnInit {
    private fetchAvailabilityDataDebounce = debounce(this.fetchAvailabilityData, 150, {
        leading: false,
        trailing: true,
    });

    /**
     * Chart options
     */
    public chartOptions!: ApexOptions;
    /**
     * Form group to control range dates
     */
    public formGroup!: FormGroup;
    /**
     * Indicates if the chart is loading
     */
    public loading = false;
    public minDay? = new Date();
    public maxDay = addMonths(new Date(), 18);
    /**
     * Time in days
     */
    public timeInDays = '';
    /**
     * Today date
     */
    private today = startOfDay(new Date());

    public showTooLargeRangeError = false;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: AvailabilityChartData,
        private translationService: TranslateService,
        private themeService: ThemeService,
        private availabilityService: AvailabilityService,
        private nucAvailabilityService: NucAvailabilityService,
        private router: Router
    ) {}

    ngOnInit(): void {
        this.minDay = this.data.face.created_at ? new Date(this.data.face.created_at) : undefined;

        this.themeService.themeChange.subscribe((isDark) => {
            this.chartOptions = cloneDeep(set(this.chartOptions, 'theme.mode', isDark ? 'dark' : 'light'));
        });

        this.initForm();
        this.initChartOptions();
        this.getChartOptionsData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        const start = new Date(this.data.startDate + DateFormat.START_HOUR);
        const end = new Date(this.data.endDate + DateFormat.END_HOUR);

        this.formGroup = new FormGroup({
            start_date: new FormControl(start),
            finish_date: new FormControl(end),
        });

        this.timeInDays = Duration.convertRangeToReadableTime(start, end, 1);

        this.formGroup.valueChanges.subscribe((value) => {
            this.timeInDays = Duration.convertRangeToReadableTime(
                value.start_date,
                addSeconds(endOfDay(value.finish_date), 1)
            );

            this.fetchAvailabilityDataDebounce(value.start_date, value.finish_date);
        });
    }

    /**
     * Initialize the chart options
     */
    private initChartOptions(): void {
        this.chartOptions = {
            series: [],
            chart: {
                type: 'bar',
                height: 350,
                stacked: true,
                stackType: '100%',
                toolbar: {
                    show: false,
                },
                width: 750,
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
            states: {
                normal: {
                    filter: {
                        type: 'none',
                    },
                },
                hover: {
                    filter: {
                        type: 'none',
                    },
                },
                active: {
                    allowMultipleDataPointsSelection: false,
                    filter: {
                        type: 'none',
                    },
                },
            },
            plotOptions: {
                bar: {
                    dataLabels: {
                        position: 'center',
                    },
                },
            },
            yaxis: {
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    maxWidth: 30,
                    minWidth: 30,
                },
            },
            dataLabels: {
                enabled: true,
                formatter: (val, opts) => {
                    // Hide the data label for the no segment series which is the number 3
                    if (opts.seriesIndex === 3) {
                        return '';
                    }

                    if (this.data.face.type_element === 'static') {
                        const bar = opts.w.globals.seriesNames[opts.seriesIndex];

                        if (
                            val === 100 &&
                            (bar === this.translationService.instant('availability.label') ||
                                bar === this.translationService.instant('past_availability.label'))
                        ) {
                            return this.translationService.instant('yes.label');
                        }

                        return this.translationService.instant('no.label');
                    }

                    if (typeof val === 'string' || typeof val === 'number') {
                        return Number(val).toFixed() + '%';
                    }
                    return '';
                },
            },
            annotations: {
                xaxis: [],
            },
            fill: {
                opacity: 1,
            },
            legend: {
                position: 'top',
                show: true,
                offsetX: 0,
                offsetY: 0,
                onItemClick: {
                    toggleDataSeries: true,
                },
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
                customLegendItems: [
                    this.translationService.instant('past_availability.label'),
                    this.translationService.instant('availability.label'),
                    this.translationService.instant('occupied.label'),
                ],
            },
            tooltip: {
                theme: 'dark',
                custom: this.customTooltip.bind(this),
            },
            theme: {
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
        };
    }

    private customTooltip({ series, seriesIndex, dataPointIndex, w }: any): string {
        let textHtml = '';
        let total: number | string = 0;
        const xaxisLabel = Dates.format(new Date(w.config.xaxis.categories[dataPointIndex]), DateFormat.DATE_08);

        if (
            this.data.face.created_at &&
            isBefore(
                new Date(w.config.xaxis.categories[dataPointIndex]),
                startOfDay(new Date(this.data.face.created_at))
            )
        ) {
            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel} </p>
                </div>
               <p class="text-md p-2 font-medium">${this.translationService.instant('face.not_created_yet')}</p>
            </div>`;
        }

        const hasError = series[3][dataPointIndex] === -1;

        if (hasError) {
            const startDate = this.formGroup.get('start_date')?.value;
            const finishDate = this.formGroup.get('finish_date')?.value;
            if (isBefore(finishDate, this.today) || isBefore(addDays(startDate, dataPointIndex), this.today)) {
                textHtml = this.translationService.instant('availability.no_segments_past');
            }

            textHtml = this.translationService.instant('availability.no_segments');

            return `
            <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
                <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                    <p class="text-base font-medium">${xaxisLabel} </p>
                </div>
               <p class="text-md p-2 font-medium text-balance max-w-72">${textHtml}</p>
            </div>`;
        }

        if (this.data.face.type_element === 'static') {
            return `
        <div class="w-max bg-slate-800/50 rounded-sm border border-slate-800">
            <div class="w-full bg-slate-950/50 flex flex-col justify-center items-start px-2 py-1">
                <p class="text-base font-medium">${xaxisLabel} </p>
            </div>
            <div class="w-full flex flex-col px-2 py-3 gap-2">
                <p class="text-md font-medium">${this.translationService.instant('availability.label')}: ${
                    seriesIndex === 2
                        ? this.translationService.instant('no.label')
                        : this.translationService.instant('yes.label')
                }</p>
            </div>
        </div>`;
        }

        let unit = '';
        switch (this.data.faceSaleType) {
            case FaceSaleType.REPRODUCTION:
                unit = this.translationService.instant('reproductions.label');
                break;
            case FaceSaleType.IMPRESSION:
                unit = this.translationService.instant('impression.label');
                break;
            case FaceSaleType.SCREEN_PERCENTAGE:
                unit = '%';
                break;
            case FaceSaleType.SLOT:
                unit = this.translationService.instant('slots.label');
                break;
            default:
                unit = this.translationService.instant('reproductions.label');
                break;
        }

        for (let i = series.length - 1; i >= 0; i--) {
            if (isUndefined(w.config.series[i].name)) {
                continue;
            }

            // error serie
            if (i === 3) {
                total -= series[i][dataPointIndex];
                continue;
            }

            total += series[i][dataPointIndex];
        }

        total = Numbers.format(this.fixValue(total));

        for (let i = series.length - 1; i >= 0; i--) {
            if (isUndefined(w.config.series[i].name)) {
                continue;
            }

            //i === 3 is the error series
            if (i === 3 && !hasError) continue;

            // It is the past bar and it is not necessary to show the data of the current availability
            if (isBefore(new Date(w.config.xaxis.categories[dataPointIndex]), this.today) && i === 1) {
                continue;
            }

            // It is the current bar and it is not necessary to show the data of the past availability
            if (!isBefore(new Date(w.config.xaxis.categories[dataPointIndex]), this.today) && i === 0) {
                continue;
            }

            const name: string = w.config.series[i].name;

            const value = Numbers.format(this.fixValue(series[i][dataPointIndex]));

            const percentage = Numbers.computePercentage(value, total, 2);

            if (this.data.faceSaleType === FaceSaleType.SCREEN_PERCENTAGE) {
                if (seriesIndex === i) {
                    textHtml += `<p class="text-md font-medium">${name}: ${percentage}</p>`;
                } else {
                    textHtml += `<p class="text-md text-slate-400 font-medium">${name}: ${percentage}</p>`;
                }
                continue;
            }

            if (seriesIndex === i) {
                textHtml += `<p class="text-md font-medium">${name}: ${value} (${percentage}) ${unit}</p>`;
            } else {
                textHtml += `<p class="text-md text-slate-400 font-medium">${name}: ${value} (${percentage}) ${unit}</p>`;
            }
        }

        textHtml =
            `<p class="text-md font-medium">${this.translationService.instant('total.label')}: ${
                this.data.faceSaleType === FaceSaleType.SCREEN_PERCENTAGE ? 100 : total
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

    private fixValue(value: number): number {
        if (this.data.faceSaleType === FaceSaleType.SLOT) {
            return Number(value.toFixed(2));
        }

        return Math.round(value);
    }

    /**
     * Format the data passed to the dialog to show it in the chart
     */
    private getChartOptionsData(): void {
        this.loading = true;

        const eachDay: Date[] = eachDayOfInterval({
            start: new Date(this.data.startDate + DateFormat.START_HOUR),
            end: new Date(this.data.endDate + DateFormat.END_HOUR),
        });

        switch (this.data.faceSaleType) {
            case FaceSaleType.REPRODUCTION:
                this.handleReproductionsSaleType(eachDay);
                break;
            case FaceSaleType.IMPRESSION:
                this.handleImpressionsSaleType(eachDay);
                break;
            case FaceSaleType.SCREEN_PERCENTAGE:
                this.handleScreenPercentageSaleType(eachDay);
                break;
            case FaceSaleType.SLOT:
                this.handleSlotsSaleType(eachDay);
                break;
            default:
                this.handleReproductionsSaleType(eachDay);
                break;
        }

        const chartOptions: ApexOptions = cloneDeep(this.chartOptions);
        const categoriesArr = eachDay.map((day) => new Date(day).toISOString());

        if (eachDay.length >= 30) {
            set(chartOptions, 'dataLabels.enabled', false);
        }
        set(chartOptions, 'xaxis.categories', categoriesArr);

        if (eachDay.length <= 90) {
            set(chartOptions, 'annotations.xaxis', this.getAnnotations(categoriesArr));
        }

        this.chartOptions = cloneDeep(chartOptions);
        this.loading = false;
    }

    private handleReproductionsSaleType(eachDay: Date[]): void {
        const pastAvailableReproductions: number[] = new Array(eachDay.length).fill(0);
        const availableReproductions: number[] = new Array(eachDay.length).fill(0);
        const occupiedArr: number[] = new Array(eachDay.length).fill(0);
        const error: number[] = new Array(eachDay.length).fill(0);

        const availability = this.data.availability;

        const { arts_minimum_duration } = this.data.face.setting!;

        eachDay.forEach((day, index) => {
            if (!availability[index]) {
                error[index] = -1;
                return;
            }

            if (
                availability[index].date !== Dates.format(day, DateFormat.DATE_01) ||
                availability[index].total_seconds === 0
            ) {
                error[index] = -1;
                return;
            }

            let totalReps = 0;
            let availableReps = 0;
            //availability[index].available_seconds is negative

            if (this.data.face.type_element === 'static') {
                totalReps = availability[index].total_seconds;
                availableReps = availability[index].available_seconds > 0 ? availability[index].available_seconds : 0;
            } else {
                totalReps = Math.trunc(availability[index].total_seconds / arts_minimum_duration);
                availableReps = Math.trunc(availability[index].available_seconds / arts_minimum_duration);
            }

            occupiedArr[index] = totalReps - availableReps;

            if (isBefore(new Date(availability[index].date + DateFormat.START_HOUR), this.today)) {
                pastAvailableReproductions[index] = availableReps > 0 ? availableReps : 0;
            } else {
                availableReproductions[index] = availableReps > 0 ? availableReps : 0;
            }
        });

        this.setChartOptions(pastAvailableReproductions, availableReproductions, occupiedArr, error);
    }

    private handleImpressionsSaleType(eachDay: Date[]): void {
        if (this.data.faceSaleType !== FaceSaleType.IMPRESSION) return;

        const pastAvailableImpacts: number[] = new Array(eachDay.length).fill(0);
        const availableImpacts: number[] = new Array(eachDay.length).fill(0);
        const occupiedArr: number[] = new Array(eachDay.length).fill(0);
        const error: number[] = new Array(eachDay.length).fill(0);

        const { impacts_per_day, arts_minimum_duration } = this.data.face.setting!;
        const availability = this.data.availability;
        const maxSeconds = Math.max(...availability.map((a) => a.total_seconds));

        eachDay.forEach((day, index) => {
            if (!availability[index]) {
                error[index] = -1;
                return;
            }

            if (
                availability[index].date !== Dates.format(day, DateFormat.DATE_01) ||
                availability[index].total_seconds === 0
            ) {
                error[index] = -1;
                return;
            }

            let totalReps = 0;
            let availableReps = 0;
            let totalImps = 0;
            let availableImp = 0;

            if (this.data.face.type_element === 'static') {
                totalImps = availability[index].total_seconds;
                availableImp = availability[index].available_seconds > 0 ? availability[index].available_seconds : 0;
            } else {
                totalReps = Math.trunc(availability[index].total_seconds / arts_minimum_duration);
                availableReps = Math.trunc(availability[index].available_seconds / arts_minimum_duration);

                totalImps = Math.round(impacts_per_day * ((totalReps * arts_minimum_duration) / maxSeconds));
                availableImp = Math.round(impacts_per_day * ((availableReps * arts_minimum_duration) / maxSeconds));
            }

            occupiedArr[index] = totalImps - availableImp;

            // The availability has not been reduced.
            if (occupiedArr[index] < 0) {
                occupiedArr[index] = totalImps - availableImp;
            }

            if (isBefore(new Date(availability[index].date + DateFormat.START_HOUR), this.today)) {
                pastAvailableImpacts[index] = availableImp > 0 ? availableImp : 0;
            } else {
                availableImpacts[index] = availableImp > 0 ? availableImp : 0;
            }
        });

        this.setChartOptions(pastAvailableImpacts, availableImpacts, occupiedArr, error);
    }

    private handleScreenPercentageSaleType(eachDay: Date[]): void {
        if (this.data.faceSaleType !== FaceSaleType.SCREEN_PERCENTAGE) return;

        const pastAvailablePer: number[] = new Array(eachDay.length).fill(0);
        const availablePerArr: number[] = new Array(eachDay.length).fill(0);
        const occupiedArr: number[] = new Array(eachDay.length).fill(0);
        const error: number[] = new Array(eachDay.length).fill(0);

        const availability = this.data.availability;

        const { arts_minimum_duration } = this.data.face.setting!;

        eachDay.forEach((day, index) => {
            if (!availability[index]) {
                error[index] = -1;
                return;
            }

            if (
                availability[index].date !== Dates.format(day, DateFormat.DATE_01) ||
                availability[index].total_seconds === 0
            ) {
                error[index] = -1;
                return;
            }

            let totalReps = 0;
            let availableReps = 0;

            if (this.data.face.type_element === 'static') {
                totalReps = availability[index].total_seconds;
                availableReps = availability[index].available_seconds > 0 ? availability[index].available_seconds : 0;
            } else {
                totalReps = Math.trunc(availability[index].total_seconds / arts_minimum_duration);
                availableReps = Math.trunc(availability[index].available_seconds / arts_minimum_duration);
            }

            const availablePer = parseFloat(((availableReps * 100) / totalReps).toFixed(2));

            occupiedArr[index] = 100 - availablePer;

            if (isBefore(new Date(availability[index].date + DateFormat.START_HOUR), this.today)) {
                pastAvailablePer[index] = availablePer;
            } else {
                availablePerArr[index] = availablePer;
            }
        });

        set(this.chartOptions, 'yaxis.max', 100);

        this.setChartOptions(pastAvailablePer, availablePerArr, occupiedArr, error);
    }

    private handleSlotsSaleType(eachDay: Date[]): void {
        if (this.data.faceSaleType !== FaceSaleType.SLOT) return;

        const pastAvailable: number[] = new Array(eachDay.length).fill(0);
        const available: number[] = new Array(eachDay.length).fill(0);
        const occupied: number[] = new Array(eachDay.length).fill(0);
        const error: number[] = new Array(eachDay.length).fill(0);

        const availability = this.data.availability;

        const { arts_minimum_duration, guaranteed_reproductions } = this.data.face.setting!;

        eachDay.forEach((day, index) => {
            const availabilityThisDay = availability.find(
                (item) => item.date === Dates.format(day, DateFormat.DATE_01)
            );
            if (!availabilityThisDay || availabilityThisDay.total_seconds === 0) {
                error[index] = -1;
                return;
            }

            let totalReps = 0;
            let availableReps = 0;

            if (this.data.face.type_element === 'static') {
                totalReps = availabilityThisDay.total_seconds;
                availableReps = availabilityThisDay.available_seconds > 0 ? availabilityThisDay.available_seconds : 0;
            } else {
                totalReps = availabilityThisDay.total_seconds / (arts_minimum_duration * guaranteed_reproductions);
                availableReps =
                    availabilityThisDay.available_seconds / (arts_minimum_duration * guaranteed_reproductions);
            }

            occupied[index] = totalReps - availableReps;

            if (isBefore(new Date(availabilityThisDay.date + DateFormat.START_HOUR), this.today)) {
                pastAvailable[index] = availableReps > 0 ? availableReps : 0;
            } else {
                available[index] = availableReps > 0 ? availableReps : 0;
            }
        });

        this.setChartOptions(pastAvailable, available, occupied, error);
    }

    private setChartOptions(
        pastAvailability: number[],
        available: number[],
        occupied: number[],
        error: number[]
    ): void {
        const chartOptions: ApexOptions = cloneDeep(this.chartOptions);

        set(chartOptions, 'series', [
            {
                name: this.translationService.instant('past_availability.label'),
                data: pastAvailability,
                color: '#0E754A',
            },
            {
                name: this.translationService.instant('availability.label'),
                data: available,
                color: '#00C875',
            },
            {
                name: this.translationService.instant('occupied.label'),
                data: occupied,
                color: 'var(--fuse-border)',
            },
            {
                name: '',
                data: error,
                color: 'rgba(0, 0, 0, 0)',
            },
        ]);

        this.chartOptions = cloneDeep(chartOptions);
    }

    private getAnnotations(categories: string[]): any[] {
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

        const dates = eachDayOfInterval({
            start: new Date(this.formGroup.controls['start_date'].value),
            end: new Date(this.formGroup.controls['finish_date'].value),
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

    /**
     * Fetch the availability data from the API after changing the date range
     * @param start : Date - Start date
     * @param end : Date - End date
     */
    private fetchAvailabilityData(start: Date, end: Date): void {
        if (this.data.module === 'media_owner') {
            this.availabilityService.getFacesFullAvailability([this.data.face!.id], start, end, true).subscribe({
                next: (response) => {
                    this.showTooLargeRangeError = false;
                    if (!response) {
                        this.loading = false;
                        return;
                    }
                    this.data.startDate = Dates.format(start, DateFormat.DATE_01);
                    this.data.endDate = Dates.format(end, DateFormat.DATE_01);
                    this.data.availability = response.data[this.data.face.id];
                    this.getChartOptionsData();
                },
                error: () => {
                    this.loading = false;
                    this.showTooLargeRangeError = true;
                },
            });
        } else if (this.data.module === 'advertiser') {
            this.nucAvailabilityService.getFacesFullAvailability([this.data.face!.id], start, end, true).subscribe({
                next: (response) => {
                    this.showTooLargeRangeError = false;
                    if (!response) {
                        this.loading = false;
                        return;
                    }
                    this.data.startDate = Dates.format(start, DateFormat.DATE_01);
                    this.data.endDate = Dates.format(end, DateFormat.DATE_01);
                    this.data.availability = response.data[this.data.face!.id];
                    this.getChartOptionsData();
                },
                error: () => {
                    this.loading = false;
                    this.showTooLargeRangeError = true;
                },
            });
        }
    }

    public viewDetails(): void {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['/cms/availability'], {
                queryParams: { startDate: this.data.startDate, endDate: this.data.endDate, faceId: this.data.face!.id },
            })
        );
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}
