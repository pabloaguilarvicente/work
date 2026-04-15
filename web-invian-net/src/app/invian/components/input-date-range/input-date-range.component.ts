/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianValidators } from '@invian/validators/validators';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { endOfDay, isAfter, isBefore } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { Subject, combineLatest, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-input-date-range',
    templateUrl: './input-date-range.component.html',
    imports: [
        MatMenuModule,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        ReactiveFormsModule,
        FormsModule,
        MatInputModule,
        MatFormFieldModule,
        MatDatepickerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianDatesPipe,
    ],
})
export class InvianInputDateRangeComponent implements OnInit, OnDestroy, OnChanges {
    /** Type Date or null */
    @Input() formControlStart: FormControl | any = new FormControl();
    /** Type Date or null */
    @Input() formControlFinish: FormControl | any = new FormControl();
    @Input() showPeriods = false;
    @Input() multiple = true;
    @Input() min: Date | null = null;
    @Input() max: Date | null = null;
    @Input() cleanable = false;
    @Input() label = 'range_dates.label';
    @Input() subscriptSizing: 'fixed' | 'dynamic' = 'fixed';

    @Output() selectionChange = new EventEmitter<any>();

    public formGroup!: FormGroup;

    public periodSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
        },
        serviceParams: {
            route: 'periods',
            params: {
                fields: ['id', 'name', 'start_date', 'finish_date', 'segments'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public segmentSelector: SelectorConfig = {
        fieldConfig: {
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
        },
        serviceParams: {
            route: 'periods/${periodId}/segments',
            params: {
                fields: ['id', 'name', 'start_date', 'finish_date'],
                contains: { fields: ['name'] },
                sort: { id: Dates.isAfterMidYear() ? SortDirection.DESC : SortDirection.ASC },
            },
        },
    };

    private onDestroy = new Subject<void>();
    public timeInDays = '';

    private selectedSegments: Segment[] = [];

    ngOnChanges(changes: SimpleChanges): void {
        if (
            (changes['formControlStart'] || changes['formControlFinish']) &&
            this.formControlStart.value &&
            this.formControlFinish.value
        ) {
            this.timeInDays = Duration.convertRangeToReadableTime(
                this.formControlStart.value,
                endOfDay(this.formControlFinish.value),
                1
            );
        }
    }

    ngOnInit(): void {
        if (!this.formControlStart) {
            throw new Error('FormControl for start is required');
        }

        if (!this.formControlFinish) {
            throw new Error('FormControl for finish is required');
        }

        if (this.showPeriods) {
            this.handleShowPeriods();
        }

        if ((this.formControlStart as FormControl).disabled && (this.formControlFinish as FormControl).disabled) {
            this.timeInDays = Duration.convertRangeToReadableTime(
                (this.formControlStart as FormControl).value,
                endOfDay((this.formControlFinish as FormControl).value),
                1
            );
        }

        if (this.min) {
            (this.formControlStart as FormControl).addValidators([InvianValidators.minDate(this.min)]);
        }

        if (this.max) {
            (this.formControlFinish as FormControl).addValidators([InvianValidators.maxDate(this.max)]);
        }

        combineLatest([
            (this.formControlStart as FormControl).valueChanges,
            (this.formControlFinish as FormControl).valueChanges,
        ])
            .pipe(takeUntil(this.onDestroy))
            .subscribe(([start, finish]) => {
                if (start && finish) {
                    this.timeInDays = Duration.convertRangeToReadableTime(start, endOfDay(finish), 1);
                }
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleShowPeriods(): void {
        this.formGroup = new FormGroup({
            periods: new FormControl({ value: null, disabled: !this.showPeriods }, [Validators.required]),
            segments: new FormControl({ value: null, disabled: true }, [Validators.required]),
        });

        this.formGroup.controls['periods'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((period) => {
            if (period) {
                this.segmentSelector = cloneDeep(
                    set(this.segmentSelector, 'serviceParams.route', `periods/${period}/segments`)
                );
                this.formGroup.controls['segments'].enable();
            } else {
                this.formGroup.controls['segments'].disable();
                this.formGroup.controls['segments'].setValue(null);
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancelSegments(): void {
        this.formGroup.get('periods')?.setValue(null);
        this.formGroup.get('segments')?.setValue(null);
        this.selectedSegments = [];
    }

    public onSegmentsChange(segments?: Segment[] | Segment): void {
        this.selectedSegments = Array.isArray(segments) ? segments : segments ? [segments] : [];
    }

    public acceptSegments(): void {
        let minStart: Date | null = null;
        let maxEnd: Date | null = null;

        this.selectedSegments.forEach((segment: Segment) => {
            const start = new Date(segment.start_date + DateFormat.START_HOUR);
            const end = new Date(segment.finish_date + DateFormat.END_HOUR);

            if (!minStart || isBefore(start, minStart)) {
                minStart = start;
            }

            if (!maxEnd || isAfter(end, maxEnd)) {
                maxEnd = end;
            }
        });

        this.formControlStart.setValue(minStart);
        this.formControlFinish.setValue(maxEnd);
        this.formControlStart.markAsDirty();
        this.formControlFinish.markAsDirty();
        this.formGroup.markAsPristine();

        this.accept();
    }

    public onClearSelection(): void {
        this.formControlStart.setValue(null);
        this.formControlFinish.setValue(null);
        this.formControlStart.markAsDirty();
        this.formControlFinish.markAsDirty();

        if (this.showPeriods) {
            this.cancelSegments();
        }
    }

    public accept(): void {
        this.selectionChange.emit({
            start: this.formControlStart.value,
            finish: this.formControlFinish.value,
        });
    }

    public onRangeInputSelected(): void {
        this.cancelSegments();
    }
}
