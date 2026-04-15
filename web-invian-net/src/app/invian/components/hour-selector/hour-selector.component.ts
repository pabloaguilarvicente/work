/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-function */
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    forwardRef,
    input,
    output,
    QueryList,
    signal,
    ViewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckbox, MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { DateRange } from '@invian/pipes/dates/dates.models';

interface HourOption {
    label: string;
    selected: boolean;
}

export const HOUR_SELECTOR_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InvianHourSelectorComponent),
    multi: true,
};

@Component({
    selector: 'invian-hour-selector',
    standalone: true,
    imports: [MatIconModule, MatButtonModule, MatMenuModule, MatCheckboxModule],
    templateUrl: './hour-selector.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [HOUR_SELECTOR_VALUE_ACCESSOR],
})
export class InvianHourSelectorComponent implements ControlValueAccessor {
    public hours = signal<HourOption[]>([
        {
            label: '00:00 - 01:00',
            selected: true,
        },
        {
            label: '01:00 - 02:00',
            selected: true,
        },
        {
            label: '02:00 - 03:00',
            selected: true,
        },
        {
            label: '03:00 - 04:00',
            selected: true,
        },
        {
            label: '04:00 - 05:00',
            selected: true,
        },
        {
            label: '05:00 - 06:00',
            selected: true,
        },
        {
            label: '06:00 - 07:00',
            selected: true,
        },
        {
            label: '07:00 - 08:00',
            selected: true,
        },
        {
            label: '08:00 - 09:00',
            selected: true,
        },
        {
            label: '09:00 - 10:00',
            selected: true,
        },
        {
            label: '10:00 - 11:00',
            selected: true,
        },
        {
            label: '11:00 - 12:00',
            selected: true,
        },
        {
            label: '12:00 - 13:00',
            selected: true,
        },
        {
            label: '13:00 - 14:00',
            selected: true,
        },
        {
            label: '14:00 - 15:00',
            selected: true,
        },
        {
            label: '15:00 - 16:00',
            selected: true,
        },
        {
            label: '16:00 - 17:00',
            selected: true,
        },
        {
            label: '17:00 - 18:00',
            selected: true,
        },
        {
            label: '18:00 - 19:00',
            selected: true,
        },
        {
            label: '19:00 - 20:00',
            selected: true,
        },
        {
            label: '20:00 - 21:00',
            selected: true,
        },
        {
            label: '21:00 - 22:00',
            selected: true,
        },
        {
            label: '22:00 - 23:00',
            selected: true,
        },
        {
            label: '23:00 - 24:00',
            selected: true,
        },
    ]);

    public excludeHours = input<string[]>();
    public name = input<string>();
    public disabledHours = computed(() => {
        return new Set(this.excludeHours());
    });
    private internalDisabled = signal(false);
    public selectedAmount = computed(() => this.hours().filter((hour) => hour.selected).length);

    hourSelect = output<DateRange<string>[]>();
    public onModelChange: any = () => {};
    public onModelTouched: any = () => {};

    @ViewChildren('checkbox') checkboxes!: QueryList<MatCheckbox>;

    public writeValue(value: DateRange<string>[]): void {
        if (value) {
            this.hours().forEach((hour) => {
                hour.selected = value.some((range) => {
                    const rangeStart = Number(this.roundeHour(range.start).split(':')[0]);
                    const rangeEnd = Number(this.roundeHour(range.end).split(':')[0]);
                    const [start, end] = hour.label.split(' - ').map((time) => Number(time.split(':')[0]));

                    return rangeStart <= rangeEnd && start >= rangeStart && end <= rangeEnd;
                });
            });
        }
    }

    public roundeHour(hour: string): string {
        const [h, m, s] = hour.split(':').map(Number);
        let hours = h;
        let minutes = m;
        const seconds = s;

        if (seconds >= 30) {
            minutes += 1;
            if (minutes === 60) {
                minutes = 0;
                hours += 1;
            }
        }

        // Limita a 24:00:00 como máximo
        if (hours === 24 && (minutes > 0 || seconds > 0)) {
            return '24:00:00';
        }

        // Ajusta a formato HH:mm:ss
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
    }

    public setDisabledState(isDisabled: boolean): void {
        this.internalDisabled.set(isDisabled);
    }

    public registerOnChange(fn: any): void {
        this.onModelChange = fn;
    }

    public registerOnTouched(fn: any): void {
        this.onModelTouched = fn;
    }

    public update(checked: boolean, index: number): void {
        this.hours.update((hours) => hours.map((hour, i) => (i === index ? { ...hour, selected: checked } : hour)));
        this.emitChange();
    }

    public onKeyDown(event: KeyboardEvent, index: number) {
        event.preventDefault();

        if (event.key === 'ArrowDown') {
            this.focusCheckbox(index + 1);
        } else if (event.key === 'ArrowUp') {
            this.focusCheckbox(index - 1);
        } else if (event.key === 'Enter') {
            this.update(!this.hours()[index].selected, index);
        }
    }

    private focusCheckbox(index: number) {
        const checkboxesArray = this.checkboxes.toArray();
        if (index >= 0 && index < checkboxesArray.length) {
            checkboxesArray[index].focus();
        }
    }

    private emitChange(): void {
        const selectedHours = this.hours()
            .filter((hour) => hour.selected)
            .map((hour) => hour.label.split(' - '));

        if (selectedHours.length === 0) {
            return;
        }
        const dateRange: DateRange<string>[] = [];
        let time: DateRange<string> = { start: selectedHours[0][0] + ':00', end: selectedHours[0][1] + ':00' };

        if (selectedHours.length === 1) {
            dateRange.push(time);
        }

        if (selectedHours.length > 1) {
            selectedHours.forEach((pairHour, index) => {
                if (index === 0) return;
                if (pairHour[0] + ':00' !== time.end) {
                    dateRange.push(time);
                    time = { start: pairHour[0] + ':00', end: pairHour[1] + ':00' };
                }

                time.end = pairHour[1] + ':00';

                if (index === selectedHours.length - 1) {
                    dateRange.push(time);
                }
            });
        }

        const cloneDateRange = dateRange.map((range) => {
            if (range.end === '24:00:00') {
                range.end = '23:59:59';
            }
            return range;
        });

        this.hourSelect.emit(cloneDateRange);
        this.onModelChange(cloneDateRange);
        this.onModelTouched();
    }
}
