/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
    Weekdays,
    getOutOfRangeDays,
    getWeekDays,
    weekdayAbbr,
} from '@invian/components/day-selector/day-select.model';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-day-selector',
    templateUrl: './day-selector.component.html',
    imports: [NgClass, MatButtonModule, MatRippleModule, TranslateModule, MatTooltipModule],
})
export class InvianDaySelectorComponent implements OnChanges {
    public readonly weekdayAbbr = weekdayAbbr;
    public readonly weekdays = getWeekDays();

    public _excludeDays = new Set<Weekdays>();
    public outOfRange = new Set<Weekdays>();
    public selectedDays = new Set<Weekdays>();
    public isRequired = false;

    @Input() disabled = false;
    @Input() readonly = false;
    @Input() range?: DateRange<string>;
    @Input() min?: number;
    @Input() excludeDays: Weekdays[] = [];
    @Input() multiple = true;
    @Input() selectControl: FormControl | any = new FormControl();
    @Input() label = '';
    @Input() defaultDays: Weekdays[] = [];
    @Input() displayType: 'button' | 'list' = 'button';

    @Output() daysSelected = new EventEmitter<Weekdays[]>();

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['excludeDays']?.currentValue) {
            this._excludeDays = new Set(this.excludeDays);
        }

        if ('selectControl' in changes) {
            this.selectedDays = new Set(this.selectControl.value);
            this.isRequired = this.selectControl.hasValidator(Validators.required);

            this.selectControl.valueChanges.subscribe((days: any) => {
                this.selectedDays = new Set(days);
            });
        }

        if (changes['defaultDays']?.currentValue) {
            this.selectedDays = new Set(this.defaultDays);
        }

        if (changes['range']?.currentValue) {
            this.outOfRange = new Set(getOutOfRangeDays(this.weekdays, changes['range'].currentValue));
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private sortSelectedDays(): Weekdays[] {
        return Array.from(this.selectedDays).sort((a, b) => this.getNumberDay(a) - this.getNumberDay(b));
    }

    private addFormControlValue(days: Weekdays[]): void {
        if (!this.selectControl) return;

        if (this.multiple) {
            const value = days.length > 0 ? days : null;
            this.selectControl.setValue(value);
        } else {
            const value = days.length > 0 ? days[0] : null;
            this.selectControl.setValue(value);
        }
        this.selectControl.markAsDirty();
        this.selectControl.markAsTouched();
        this.selectControl.updateValueAndValidity();
    }

    private getNumberDay(day: Weekdays): number {
        return Object.values(Weekdays).indexOf(day);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public emitDaysSelected(): void {
        this.daysSelected.emit(this.sortSelectedDays());
    }

    /**
     * Store the selected day and emit the selected days
     * @param day : Weekdays - Day to select
     */
    public selectDay(day: Weekdays) {
        if (this.readonly) return;
        if (this.multiple) {
            // Deleting day
            if (this.selectedDays.has(day)) {
                if (this.min && this.selectedDays.size <= this.min) return;
                this.selectedDays.delete(day);
            }
            // Adding day
            else {
                this.selectedDays.add(day);
            }
        } else {
            this.selectedDays.clear();
            this.selectedDays.add(day);
        }
        const sorted = this.sortSelectedDays();
        this.addFormControlValue(sorted);
        this.emitDaysSelected();
    }
}
