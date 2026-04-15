import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import {
    AbstractControl,
    FormControl,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    ValidationErrors,
    ValidatorFn,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTimepickerModule } from '@angular/material/timepicker';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { getRelativeDate } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule } from '@ngx-translate/core';
import { CalendarEvent } from 'angular-calendar';
import { endOfDay, getDate, getDay, getHours, getMinutes, isValid, set, startOfDay } from 'date-fns';

export interface SegmentRangeDialogRanges {
    end_hour: Date;
    start_hour: Date;
}

export interface SegmentRangeDialogResponse {
    edit: boolean;
    ranges: SegmentRangeDialogRanges[];
}

interface DayWeek {
    name: string;
    value: number;
}

interface FormControlValue {
    all_day: boolean;
    days: number | number[];
    end_hour: Date;
    start_hour: Date;
}

interface HourRange {
    end: string;
    start: string;
}

@Component({
    selector: 'app-segment-range-dialog',
    templateUrl: './segment-range-dialog.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatSelectModule,
        MatSlideToggleModule,
        MatFormFieldModule,
        MatTimepickerModule,
        MatInputModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
    providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }],
})
export class SegmentRangeDialogComponent implements OnInit {
    public formGroup: FormGroup;
    public hourRange: HourRange = {
        start: '00:00:00',
        end: '01:00:00',
    };
    public multiple = false;
    public daysList: DayWeek[] = [
        {
            name: 'Sunday',
            value: 0,
        },
        {
            name: 'Monday',
            value: 1,
        },
        {
            name: 'Tuesday',
            value: 2,
        },
        {
            name: 'Wednesday',
            value: 3,
        },
        {
            name: 'Thursday',
            value: 4,
        },
        {
            name: 'Friday',
            value: 5,
        },
        {
            name: 'Saturday',
            value: 6,
        },
    ];

    /**
     * Constructor
     */
    constructor(
        public matDialogRef: MatDialogRef<SegmentRangeDialogComponent, SegmentRangeDialogResponse>,
        @Inject(MAT_DIALOG_DATA) public data: CalendarEvent | null
    ) {
        this.formGroup = new FormGroup(
            {
                days: new FormControl<number | number[] | null>(null, [Validators.required]),
                start_hour: new FormControl<Date>(startOfDay(new Date()), [Validators.required]),
                end_hour: new FormControl<Date>(endOfDay(new Date()), [Validators.required]),
                all_day: new FormControl(false),
            },
            { validators: timeRangeValidator }
        );

        this.formGroup.controls['start_hour'].valueChanges.subscribe((value) => {
            if (!isValid(value)) return;

            this.handleHourRange(value, this.formGroup.controls['end_hour'].value);
        });

        this.formGroup.controls['end_hour'].valueChanges.subscribe((value) => {
            if (!isValid(value)) return;

            this.handleHourRange(this.formGroup.controls['start_hour'].value, value);
        });
    }

    ngOnInit(): void {
        if (!this.data) {
            this.multiple = true;
            return;
        }

        this.multiple = false;

        this.formGroup.patchValue({
            all_day: getHours(this.data.start) === 0 && Dates.isLastSecondOfDay(this.data.end!),
            days: getDay(this.data.start),
            start_hour: this.data.start,
            end_hour: this.data.end,
        });

        this.formGroup.updateValueAndValidity();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleHourRange(start: Date, end: Date): void {
        this.hourRange = {
            start: this.formatHour(start),
            end: this.formatHour(end),
        };
    }

    private formatHour(value: Date): string {
        const time = Dates.format(value, DateFormat.HOUR_03);

        // If the end hour is 23:59, we set it to 23:59:59
        if (time === '23:59') {
            value = endOfDay(value);
        }

        return Dates.format(value, DateFormat.HOUR_01);
    }

    private onCreateSegments(value: FormControlValue): void {
        const ranges: SegmentRangeDialogRanges[] = [];

        (value.days as number[]).forEach((day: number) => {
            const date = getRelativeDate(day);

            const hourRange = {
                start_hour: set(date, {
                    hours: getHours(value.start_hour),
                    minutes: getMinutes(value.start_hour),
                    seconds: 0,
                }),
                end_hour: set(date, {
                    hours: getHours(value.end_hour),
                    minutes: getMinutes(value.end_hour),
                    seconds: 0,
                }),
            };

            const endHourTime = Dates.format(value.end_hour, DateFormat.HOUR_03);

            // If the end hour is 23:59, we set it to 23:59:59
            if (endHourTime === '23:59') {
                hourRange.end_hour = endOfDay(hourRange.end_hour);
            }

            ranges.push(hourRange);
        });

        this.matDialogRef.close({
            edit: false,
            ranges: ranges,
        });
    }

    private onSaveSegments(value: FormControlValue): void {
        if (!this.data) return;

        const date = getDate(getRelativeDate(value.days as number));

        const hourRange = {
            start_hour: set(this.data.start, {
                date: date,
                hours: getHours(value.start_hour),
                minutes: getMinutes(value.start_hour),
                seconds: 0,
            }),
            end_hour: set(this.data.end!, {
                date: date,
                hours: getHours(value.end_hour),
                minutes: getMinutes(value.end_hour),
                seconds: 0,
            }),
        };

        const endHourTime = Dates.format(value.end_hour, DateFormat.HOUR_03);

        // If the end hour is 23:59, we set it to 23:59:59
        if (endHourTime === '23:59') {
            hourRange.end_hour = endOfDay(hourRange.end_hour);
        }

        this.matDialogRef.close({
            edit: true,
            ranges: [hourRange],
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public allDaySelected(value: boolean): void {
        if (value) {
            this.formGroup.controls['start_hour'].setValue(startOfDay(new Date()));
            this.formGroup.controls['end_hour'].setValue(endOfDay(new Date()));
            this.formGroup.controls['start_hour'].disable();
            this.formGroup.controls['end_hour'].disable();
            return;
        }

        this.formGroup.controls['start_hour'].enable();
        this.formGroup.controls['end_hour'].enable();

        if (this.data) {
            this.formGroup.controls['start_hour'].setValue(this.data.start!);
            this.formGroup.controls['end_hour'].setValue(this.data.end!);
            return;
        }

        this.formGroup.controls['start_hour'].setValue(startOfDay(new Date()));
        this.formGroup.controls['end_hour'].setValue(endOfDay(new Date()));
    }

    public onCancel(): void {
        this.matDialogRef.close();
    }

    public onSave(): void {
        const value = this.formGroup.getRawValue();

        if (this.multiple) {
            this.onCreateSegments(value);
            return;
        }

        this.onSaveSegments(value);
    }
}

export const timeRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const startHour = control.get('start_hour')?.value;
    const endHour = control.get('end_hour')?.value;

    if (startHour !== null && endHour !== null && startHour >= endHour) {
        return { invalidTimeRange: true };
    }

    return null;
};
