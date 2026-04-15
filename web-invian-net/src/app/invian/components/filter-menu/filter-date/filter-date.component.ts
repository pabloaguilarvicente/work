/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDateRangePicker, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { getLocaleLanguage } from '@core/translate/translate.model';
import { RangeFormat } from '@invian/components/date-picker/date-picker.component';
import { FastDateFilter } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { FieldConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { Period, Segment } from '@modules/admin/settings/general/periods/period.model';
import { PeriodsService } from '@modules/admin/settings/general/periods/periods.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import {
    Locale,
    addDays,
    addMonths,
    addWeeks,
    addYears,
    endOfDay,
    formatDistanceStrict,
    startOfDay,
    subMonths,
    subWeeks,
    subYears,
} from 'date-fns';

@Component({
    selector: 'invian-filter-date',
    templateUrl: './filter-date.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatListModule,
        MatSelectModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianMapToArrayPipe,
        InvianDatesPipe,
        InvianFormSelectFieldComponent,
    ],
})
export class InvianFilterDateComponent implements OnInit, OnChanges {
    private currentFastDate?: string;
    private currentRangeDate?: DateRange<Date>;
    private currentSegment?: Segment;
    private selectedPeriod: Period | null = null;

    /**
     * Whether the date range is clearable or not
     */
    @Input() clearable = false;
    /**
     * Whether the date range is disabled or not
     */
    @Input() disabled = false;
    /**
     * Default fast date, if null a message will be displayed
     */
    @Input() fastDateDefault?: string;
    /**
     * Fast date range, it will be displayed on the left menu
     */
    @Input() fastDateRangesMap?: Map<string, DateRange<Date>>;
    /**
     * Whether the date range is restored or not
     */
    @Input() restoreKey = 'dateFilter';
    /**
     * Input form for the date range
     */
    @Input() formGroup: FormGroup;
    /**
     * Defines if the label is goint to be automatically set or not
     */
    @Input() formatLabel?: ((label: string) => string) | null = null;
    /**
     * Max date for the date range, it does not affect the fast date range
     */
    @Input() maxDate?: Date = new Date();
    /**
     * Max range availabile for the date range
     */
    @Input() maxRange?: RangeFormat;
    /**
     * Min date for the date range, it does not affect the fast date range
     */
    @Input() minDate?: Date;
    /**
     * Default date range, if null a message will be displayed
     */
    @Input() rangeDateDefault?: DateRange<Date>;
    /**
     * Whether the date range is restored or not
     */
    @Input() restoreParams = false;
    /**
     * Whether the fast date list is shown or not
     */
    @Input() showFastDate = true;
    /**
     * Whether the periods are shown or not
     */
    @Input() showPeriods = false;
    /**
     * Whether the calendar range picker is shown or not
     */
    @Input() showRangePicker = true;
    /**
     * Title of the date range
     */
    @Input() title = 'created_date.label';
    /**
     * Value type 'date' or 'string'
     */
    @Input() valueType: 'date' | 'string' = 'string';
    /**
     * Event emitted when the date range is changed
     */
    @Output() rangeDatesChange = new EventEmitter<FastDateFilter<Date>>();
    @ViewChild(MatDateRangePicker) dateRangePicker!: MatDateRangePicker<Date>;
    @ViewChild('fastDateTrigger') fastDateMenu!: MatMenuTrigger;

    public fastDateSelected: string | null = null;
    public periodsFieldConfig: FieldConfig = {
        value: 'id',
        labels: 'name',
        captions: (row) =>
            ` ${Dates.formatRange({
                start: new Date(row.start_date + DateFormat.START_HOUR),
                end: new Date(row.finish_date + DateFormat.END_HOUR),
            })}`,
    };
    public periodsOptions: Map<number, Period> = new Map<number, Period>();
    public segmentsFieldConfig: FieldConfig = {
        value: 'id',
        labels: 'name',
        captions: (row) =>
            ` ${Dates.formatRange({
                start: new Date(row.start_date + DateFormat.START_HOUR),
                end: new Date(row.finish_date + DateFormat.END_HOUR),
            })}`,

        status: (row) => {
            if (!row?.start_date || !row?.finish_date) return null;

            const today = new Date();
            const start = new Date(row.start_date + DateFormat.START_HOUR);
            const end = new Date(row.finish_date + DateFormat.END_HOUR);

            if (today > end) {
                return 'gray';
            }

            if (today > start && today < end) {
                return 'success';
            }

            return 'slate';
        },
    };
    public segmentsOptions: Map<number, Segment> = new Map<number, Segment>();
    public selectedSegment: Segment | null = null;

    protected maxRangeLabel = '';

    /**
     * constructor
     */
    constructor(
        private invianFiltersService: InvianFiltersService,
        private periodsService: PeriodsService
    ) {
        this.formGroup = new FormGroup({
            start: new FormControl(null),
            end: new FormControl(null),
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('rangeDateDefault' in changes && !changes['rangeDateDefault'].firstChange) {
            //Validate if fast date is available
            if (this.showFastDate) {
                this.formGroup.controls['fastDate'].reset();
                this.fastDateSelected = null;
            }

            //Validate if range date picker is available
            if (this.showRangePicker) {
                this.formGroup.controls['start'].setValue(this.rangeDateDefault?.start);
                this.formGroup.controls['end'].setValue(this.rangeDateDefault?.end);
            }
        }

        if ('fastDateDefault' in changes && !changes['fastDateDefault'].firstChange) {
            const rangeDate = this.fastDateRangesMap!.get(this.fastDateDefault!);
            this.formGroup.controls['fastDate'].setValue([this.fastDateDefault]);
            this.fastDateSelected = this.fastDateDefault!;

            if (rangeDate) {
                this.formGroup.controls['start'].setValue(rangeDate.start);
                this.formGroup.controls['end'].setValue(rangeDate.end);
            }
        }

        if (changes['maxRange']?.currentValue) {
            const firstDate = new Date();
            let lastDate = new Date();

            switch ((changes['maxRange'].currentValue as RangeFormat).unit) {
                case 'day':
                    lastDate = addDays(firstDate, changes['maxRange'].currentValue.amount);
                    break;
                case 'week':
                    lastDate = addWeeks(firstDate, changes['maxRange'].currentValue.amount);
                    break;
                case 'month':
                    lastDate = addMonths(firstDate, changes['maxRange'].currentValue.amount);
                    break;
                case 'year':
                    lastDate = addYears(firstDate, changes['maxRange'].currentValue.amount);
                    break;
            }

            const locale: Locale = getLocaleLanguage();

            this.maxRangeLabel = formatDistanceStrict(firstDate, lastDate, {
                locale: locale,
                unit: changes['maxRange'].currentValue.unit,
            });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------
    ngOnInit(): void {
        if (this.showPeriods) this.handleShowPeriods();
        if (this.showFastDate) this.formGroup.addControl('fastDate', new FormControl([], Validators.required));

        if (!this.fastDateRangesMap) {
            this.fastDateRangesMap = this.getDefaultFastDateRangeMap();
        }

        if (this.restoreParams) {
            const savedFilter = this.invianFiltersService.getFiltersByRoute(window.location.pathname);

            this.handleDefaultValues(
                savedFilter?.[this.restoreKey + 'Range'] ?? this.rangeDateDefault,
                savedFilter?.[this.restoreKey + 'Fast'] ?? this.fastDateDefault,
                savedFilter?.[this.restoreKey + 'Segment']
            );
        } else {
            this.handleDefaultValues(this.rangeDateDefault, this.fastDateDefault);
        }

        this.currentSegment = this.formGroup.controls['segments']?.value;
        this.currentFastDate = this.formGroup.controls['fastDate']?.value;
        this.currentRangeDate = {
            start: this.formGroup.controls['start']?.value,
            end: this.formGroup.controls['end']?.value,
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Accept the fast date selected
     */
    public acceptFastDate(): void {
        this.resetSegmentSection();

        if (!this.formGroup.controls['fastDate'].value) {
            if (this.clearable) {
                this.rangeDatesChange.emit({
                    label: '',
                    range: null,
                });
            }

            this.close();
            return;
        }

        this.fastDateSelected = this.formGroup.controls['fastDate'].value[0];

        const currentRange = this.fastDateRangesMap!.get(this.fastDateSelected!);

        if (currentRange) {
            this.formGroup.patchValue(currentRange);

            this.rangeDatesChange.emit({
                label: this.fastDateSelected!,
                range: currentRange,
            });
        }

        this.close();
    }

    public acceptSegments(): void {
        if (!this.selectedSegment) {
            if (this.clearable) {
                this.rangeDatesChange.emit({
                    label: '',
                    range: null,
                });
            }

            this.close();
            return;
        }

        const { start_date, finish_date } = this.selectedSegment;

        //Validate if fast date is available
        if (this.showFastDate) {
            this.formGroup.controls['fastDate'].reset();
            this.fastDateSelected = null;
        }

        const start = new Date(start_date + DateFormat.START_HOUR);
        const end = new Date(finish_date + DateFormat.END_HOUR);

        //Validate if range date picker is available
        if (this.showRangePicker) {
            this.formGroup.controls['start'].setValue(start);
            this.formGroup.controls['end'].setValue(end);
        }

        //TODO: Change label to the name of the segment and recover the id on recover filters
        this.rangeDatesChange.emit({
            label: 'custom',
            period: this.selectedPeriod,
            segment: this.selectedSegment,
            range: {
                start,
                end,
            },
        });

        this.close();
    }

    /**
     * Apply (accept) the date range selected and emit the event
     */
    public applyDateRangeAndEmit(): void {
        const range = {
            start: this.formGroup.controls['start'].value,
            end: this.formGroup.controls['end'].value,
        } as DateRange<Date>;

        if (range) {
            range.end = endOfDay(range.end ?? range.start);
            this.formGroup.get('end')?.setValue(range.end);

            //Validate if fast date is available
            if (this.showFastDate) {
                this.formGroup.controls['fastDate'].reset();
                this.fastDateSelected = null;
            }
            this.resetSegmentSection();

            this.rangeDatesChange.emit({
                label: 'custom',
                range,
            });
        }

        this.close();
    }

    /**
     * Restore the current values or the saved values
     */
    public cancel(): void {
        this.formGroup.reset();

        if (this.restoreParams) {
            const savedFilter = this.invianFiltersService.getFiltersByRoute(window.location.pathname);

            const rangeDate = savedFilter?.[this.restoreKey + 'Range'] ?? this.rangeDateDefault;
            const fastDate = savedFilter?.[this.restoreKey + 'Fast'] ?? this.fastDateDefault;
            const segmentDate = savedFilter?.[this.restoreKey + 'Segment'];

            this.handleDefaultValues(rangeDate, fastDate, segmentDate);
        } else {
            this.handleDefaultValues(this.currentRangeDate, this.currentFastDate, this.currentSegment);
        }

        this.close(false);
    }

    public computeRanges(startDate: string, finishDate: string): string {
        if (!startDate || !finishDate) return '';
        return Dates.formatRange({
            start: new Date(startDate + DateFormat.START_HOUR),
            end: new Date(finishDate + DateFormat.END_HOUR),
        });
    }

    /**
     * Delete the date range selected
     * @param $event : event - Stop propagation
     * @param close : boolean - Close the menu inmediatly. False = Fast Date and True = Date Range
     */
    public deleteRangeDate($event: any, close: boolean): void {
        $event.stopPropagation();
        this.formGroup.reset();

        if (close) {
            this.rangeDatesChange.emit({
                label: '',
                range: null,
            });
            this.close();
            return;
        }

        if (this.showPeriods) {
            this.selectedPeriod = null;
            this.selectedSegment = null;
            this.currentSegment = undefined;
            this.formGroup.controls['periods'].markAsDirty();
            this.formGroup.controls['segments'].markAsDirty();
            this.formGroup.controls['segments'].disable();
        }

        if (this.showFastDate) {
            this.fastDateSelected = null;
            this.currentFastDate = undefined;
            this.formGroup.controls['fastDate'].markAsDirty();
        }

        if (this.showRangePicker) {
            this.formGroup.controls['start'].markAsDirty();
            this.formGroup.controls['end'].markAsDirty();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close the mens and save the current values if the param is true
     * @param savedCurrentValues : boolean - Whether the current values are saved or not
     */
    private close(savedCurrentValues = true): void {
        if (savedCurrentValues) {
            //Check if the option is available and save the current values of segments
            if (this.showPeriods) {
                if (this.selectedPeriod && this.selectedSegment) {
                    this.currentSegment = {
                        ...this.selectedSegment,
                        period: this.selectedPeriod,
                    };
                } else {
                    this.currentSegment = undefined;
                }

                this.saveFilterOnLocalStorage(this.currentSegment, 'Segment');
            }

            //Check if the option is available and save the current values of the range date
            if (this.showRangePicker) {
                this.currentRangeDate = this.formGroup.value;

                this.saveFilterOnLocalStorage(this.currentRangeDate, 'Range');
            }

            //Check if the option is available and save the current values of fast date
            if (this.showFastDate) {
                if (this.formGroup.controls['fastDate'].value) {
                    this.currentFastDate = this.formGroup.controls['fastDate'].value[0];
                } else {
                    this.currentFastDate = undefined;
                }

                this.saveFilterOnLocalStorage(this.currentFastDate, 'Fast');
            }
        }

        if (this.showPeriods) {
            this.formGroup.controls['periods'].markAsPristine();
            this.formGroup.controls['segments'].markAsPristine();
        }

        if (this.showFastDate) {
            this.formGroup.controls['fastDate'].markAsPristine();

            if (this.fastDateMenu.menuOpen) this.fastDateMenu.closeMenu();
        }

        if (this.showRangePicker) {
            this.formGroup.controls['start'].markAsPristine();
            this.formGroup.controls['end'].markAsPristine();
            if (this.dateRangePicker.opened) this.dateRangePicker.close();
        }
    }

    /**
     *  Get the default fast date range map
     * @returns Map<string, DateRange<Date>>
     */
    private getDefaultFastDateRangeMap(): Map<string, DateRange<Date>> {
        const today = new Date();
        const rangeDates = new Map<string, DateRange<Date>>();

        rangeDates.set('time_system.today', {
            start: startOfDay(today),
            end: today,
        } as DateRange<Date>);
        rangeDates.set('time_system.last_week', {
            start: startOfDay(subWeeks(today, 1)),
            end: today,
        } as DateRange<Date>);
        rangeDates.set('time_system.last_month', {
            start: startOfDay(subMonths(today, 1)),
            end: today,
        } as DateRange<Date>);
        rangeDates.set('time_system.last_year', {
            start: startOfDay(subYears(today, 1)),
            end: today,
        } as DateRange<Date>);

        return rangeDates;
    }

    private getPeriodSegments(periodId: number): void {
        const params = {
            fields: ['id', 'name', 'start_date', 'finish_date'],
            sort: { id: Dates.isAfterMidYear() ? SortDirection.DESC : SortDirection.ASC },
        };
        this.periodsService.getPeriodSegments(periodId, params).subscribe((response) => {
            this.segmentsOptions = new Map<number, Segment>(response.data.map((segment) => [segment.id, segment]));

            if (this.formGroup.controls['segments'].value) {
                this.selectedSegment = this.segmentsOptions.get(this.formGroup.controls['segments'].value) ?? null;
            }
        });
    }

    private getPeriods(): void {
        this.formGroup.controls['periods'].disable();
        const params = {
            fields: ['id', 'name', 'start_date', 'finish_date'],
            sort: { id: SortDirection.DESC },
        };
        this.periodsService.getPeriods(params).subscribe((response) => {
            this.formGroup.controls['periods'].enable();
            this.periodsOptions = new Map<number, Period>(response.data.map((period) => [period.id, period]));

            if (this.formGroup.controls['periods'].value) {
                this.selectedPeriod = this.periodsOptions.get(this.formGroup.controls['periods'].value) ?? null;
            }
        });
    }

    /**
     * Handle the default values, accepts default values or saved values
     * @param rangeDate : DateRange - Default date range
     * @param fastDate : string - Default fast date
     */
    private handleDefaultValues(rangeDate?: DateRange<Date>, fastDate?: string, segmentDate?: Segment): void {
        if (fastDate && this.showFastDate) {
            rangeDate = this.fastDateRangesMap!.get(fastDate);

            this.formGroup.controls['fastDate'].setValue([fastDate]);

            this.fastDateSelected = fastDate;
        } else {
            this.fastDateSelected = null;
        }

        if (segmentDate && this.showPeriods) {
            this.formGroup.controls['periods'].setValue(segmentDate.period.id);
            this.formGroup.controls['segments'].setValue(segmentDate.id);

            rangeDate = {
                start: new Date(segmentDate.start_date + DateFormat.START_HOUR),
                end: new Date(segmentDate.finish_date + DateFormat.END_HOUR),
            };

            this.selectedPeriod = segmentDate.period;
            this.selectedSegment = segmentDate;
        } else {
            this.selectedPeriod = null;
            this.selectedSegment = null;
        }

        if (rangeDate) {
            this.formGroup.controls['start'].setValue(rangeDate.start);
            this.formGroup.controls['end'].setValue(rangeDate.end);
        }
    }

    /**
     * Create the controls for the periods and segments, obtains the periods and create a subscription
     * for the periods control
     */
    private handleShowPeriods(): void {
        this.formGroup.addControl('periods', new FormControl(null, Validators.required));
        this.formGroup.addControl(
            'segments',
            new FormControl({
                value: null,
                disabled: true,
            })
        );

        this.getPeriods();

        this.formGroup.controls['periods'].valueChanges.subscribe((periodId: any) => {
            if (!periodId) return;

            this.selectedSegment = null;
            this.selectedPeriod = this.periodsOptions.get(periodId) ?? null;

            this.getPeriodSegments(periodId);

            this.formGroup.controls['segments'].enable();
        });

        this.formGroup.controls['segments'].valueChanges.subscribe((segmentId: any) => {
            if (!segmentId) return;
            this.selectedSegment = this.segmentsOptions.get(segmentId) ?? null;
        });
    }

    /**
     *  Reset the segment section
     */
    private resetSegmentSection(): void {
        if (!this.showPeriods) return;

        this.selectedSegment = null;
        this.selectedPeriod = null;

        this.formGroup.controls['periods'].reset();
        this.formGroup.controls['segments'].reset();
        this.formGroup.controls['segments'].disable();
    }

    /**
     * Use the filter service to save the data on local storage
     * @param data : any - Data to save
     * @param key : string - Key to save
     * @returns
     */
    private saveFilterOnLocalStorage(data: any, key: string): void {
        if (!this.restoreParams) return;

        if (data) {
            this.invianFiltersService.set(this.restoreKey + key, data);
        } else {
            this.invianFiltersService.remove(this.restoreKey + key);
        }
    }
}
