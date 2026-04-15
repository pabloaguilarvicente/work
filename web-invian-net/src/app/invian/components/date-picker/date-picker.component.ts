import { booleanAttribute, Component, input, OnChanges, output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { DateRange, MatDatepickerModule } from '@angular/material/datepicker';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { addDays, addMonths, addWeeks, addYears, isAfter } from 'date-fns';

export interface RangeFormat {
    amount: number;
    unit: 'day' | 'week' | 'month' | 'year';
}

/**
 * Date picker component that allows to select a range of dates. Created to replace the default date picker
 * Not ready to use, still in development
 * Version: 0.1.0
 */

@Component({
    selector: 'invian-date-picker',
    templateUrl: './date-picker.component.html',
    imports: [MatIcon, MatTooltip, MatButtonModule, MatMenuModule, MatDatepickerModule, TranslateModule, FormsModule],
})
export class InvianDatePickerComponent implements OnChanges {
    tooltip = input<string | null>();
    disabled = input(false, { transform: booleanAttribute });
    min = input<Date | null>(null);
    max = input<Date | null>(null);

    maxRange = input<RangeFormat | null>(null);

    clearable = input(false, { transform: booleanAttribute });
    defaultDate = input<DateRange<Date> | null>(null);

    startControl = input<FormControl | any>(null);
    endControl = input<FormControl | any>(null);

    selectedDate: DateRange<Date> | null = null;

    startDate: Date | null = null;
    endDate: Date | null = null;

    customMaxDate = signal<Date | null>(null);

    selectedChange = output<DateRange<Date> | null>();
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['defaultDate']) {
            this.selectedDate = changes['defaultDate'].currentValue;
        }
    }

    onDateSelection(date: Date | null): void {
        if (!date) return;
        if (!this.startDate || (this.startDate && this.endDate)) {
            // Start a new range
            this.startDate = date;
            this.endDate = null;
        } else if (isAfter(date, this.startDate)) {
            // Set the end date
            this.endDate = date;
        } else {
            // If selected date is before start date, reset range
            this.endDate = this.startDate;
            this.startDate = date;
        }

        if (this.startControl()) {
            this.startControl().setValue(this.startDate);
        }

        if (this.endControl()) {
            this.endControl().setValue(this.endDate);
        }

        if (this.maxRange() && this.startDate) {
            switch (this.maxRange()!.unit) {
                case 'day':
                    this.customMaxDate.set(addDays(this.startDate, this.maxRange()!.amount));
                    break;
                case 'week':
                    this.customMaxDate.set(addWeeks(this.startDate, this.maxRange()!.amount));
                    break;
                case 'month':
                    this.customMaxDate.set(addMonths(this.startDate, this.maxRange()!.amount));
                    break;
                case 'year':
                    this.customMaxDate.set(addYears(this.startDate, this.maxRange()!.amount));
                    break;
            }
        }

        this.selectedDate = new DateRange<Date>(this.startDate, this.endDate);
    }

    deleteRangeDate(): void {
        this.startDate = null;
        this.endDate = null;
        this.selectedDate = null;
        this.selectedChange.emit(null);
    }

    dateClass = (cellDate: Date): string => {
        if (this.startDate && this.endDate && cellDate >= this.startDate && cellDate <= this.endDate) {
            return 'bg-sucess-600/50 rounded-full';
        }
        return '';
    };

    cancel(): void {
        this.selectedDate = this.defaultDate();
    }

    save(): void {
        this.selectedChange.emit(this.selectedDate);
    }
}
