import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { PeriodType } from '@modules/admin/settings/general/period-types/period-types.model';
import { Period } from '@modules/admin/settings/general/periods/period.model';
import { PeriodsService } from '@modules/admin/settings/general/periods/periods.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { endOfDay } from 'date-fns';
import { combineLatest } from 'rxjs';

@Component({
    selector: 'periods-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        MatDatepickerModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
    ],
})
export class BasicInformationComponent implements OnChanges {
    /**
     * Store data of the selected period type when creating a new period.
     * Useful to generate the segments
     */
    private periodTypeSelected?: PeriodType;

    /**
     * Mode to create or update a period
     */
    @Input() mode: 'create' | 'update' = 'create';

    /**
     * Period to be updated
     */
    @Input() period?: Period;

    /**
     * Event to emit the period created or updated
     */
    @Output() fullfilled = new EventEmitter<Period>();

    /**
     * Form group to create or update a period
     */
    public formGroup: FormGroup;

    /**
     * Configuration to select the period type
     */
    public periodTypesConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (option: PeriodType) => `${this.getTimeTranslation(option.quantity, option.date_type)}`,
        },
        serviceParams: {
            route: 'periods/types',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name', 'quantity', 'date_type'],
                contains: { fields: ['name'] },
            },
        },
    };

    /**
     * Store a readable time range between the start and finish date
     */
    public timeInDays = '';

    constructor(
        private translateService: TranslateService,
        private periodsService: PeriodsService,
        private router: Router
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(64)]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            types_periods_id: new FormControl(null, [Validators.required]),
        });

        combineLatest([
            this.formGroup.controls['start_date'].valueChanges,
            this.formGroup.controls['finish_date'].valueChanges,
        ]).subscribe(([start, finish]) => {
            if (start && finish) {
                this.timeInDays = Duration.convertRangeToReadableTime(start, endOfDay(finish), 1);
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['period']?.currentValue) {
            this.patchPeriod(changes['period'].currentValue);
        }

        if (changes['mode']?.currentValue === 'create') {
            this.formGroup.controls['types_periods_id'].enable();
            this.formGroup.controls['start_date'].enable();
            this.formGroup.controls['finish_date'].enable();
        }

        if (changes['mode']?.currentValue === 'update') {
            this.formGroup.controls['types_periods_id'].disable();
            this.formGroup.controls['start_date'].disable();
            this.formGroup.controls['finish_date'].disable();
        }
    }

    /**
     * Cancel the creation or update of a period
     */
    onCancel(): void {
        if (this.mode === 'create') {
            this.router.navigate(['/settings/general/periods']);
        } else if (this.mode === 'update' && this.period) {
            this.patchPeriod(this.period);
        }
    }

    /**
     * Save or update a period
     */
    onSaveOrNext(): void {
        if (this.formGroup.invalid) return;

        if (this.mode === 'update' && this.period) {
            this.formGroup.disable();
            this.periodsService.updatePeriod(this.period?.id, this.formGroup.value).subscribe({
                next: (response) => {
                    this.period = response.data;
                    this.fullfilled.emit(this.period);
                    this.formGroup.controls['name'].enable();
                    this.formGroup.markAsPristine();
                },
                error: () => {
                    this.formGroup.controls['name'].enable();
                },
            });
        } else if (this.mode === 'create' && this.periodTypeSelected) {
            const value = this.formGroup.value;
            this.fullfilled.emit({
                id: 0,
                name: value.name,
                start_date: Dates.format(value.start_date, DateFormat.DATE_01),
                finish_date: Dates.format(value.finish_date, DateFormat.DATE_01),
                type: this.periodTypeSelected,
                enabled: true,
                segments: 0,
            });
        }
    }

    /**
     * Set the selected period type. It is used to generate the segments
     * @param event : PeriodType - The selected period type
     */
    onTypePeriodChange(event: PeriodType): void {
        this.periodTypeSelected = event;
    }

    /**
     * Patch the period to the form group
     * @param period : Period - The period to be patched
     */
    private patchPeriod(period: Period): void {
        if (this.mode === 'create') return;
        this.period = period;
        this.formGroup.patchValue({
            name: this.period?.name,
            start_date: new Date(this.period?.start_date + DateFormat.START_HOUR),
            finish_date: new Date(this.period?.finish_date + DateFormat.START_HOUR),
            types_periods_id: this.period?.type.id,
        });
    }

    /**
     * Translates the time unit on the option caption of the period type selector
     * @param value : number - The value to be translated
     * @param time : 'day' | 'week' | 'month' | 'year' - The time unit
     * @returns string - The translated value
     */
    private getTimeTranslation(value: number, time: 'day' | 'week' | 'month' | 'year'): string {
        const value_s = value.toString() + ' ';
        switch (time) {
            case 'day':
                if (value > 1) return value_s + this.translateService.instant('time_system.days');
                return value_s + this.translateService.instant('time_system.day');
            case 'week':
                if (value > 1) return value_s + this.translateService.instant('time_system.weeks');
                return value_s + this.translateService.instant('time_system.week');
            case 'month':
                if (value > 1) return value_s + this.translateService.instant('time_system.months');
                return value_s + this.translateService.instant('time_system.month');
            case 'year':
                if (value > 1) return value_s + this.translateService.instant('time_system.years');
                return value_s + this.translateService.instant('time_system.year');
        }
    }
}
