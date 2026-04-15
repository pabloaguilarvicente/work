import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    booleanAttribute,
    Component,
    computed,
    ElementRef,
    forwardRef,
    input,
    OnChanges,
    OnInit,
    output,
    signal,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { TranslateModule } from '@ngx-translate/core';
import {
    addWeeks,
    differenceInDays,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    getDay,
    isAfter,
    isBefore,
    isValid,
    startOfDay,
    startOfMonth,
    startOfWeek,
    subDays,
    subWeeks,
} from 'date-fns';
import { cloneDeep, difference, isEqual, pickBy, set } from 'lodash-es';

import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Subject } from 'rxjs';
import {
    getDatesFromWeekdays,
    getWeekDayFromDate,
    getWeekdayIndex,
    getWeekDays,
    Weekdays,
} from '../day-selector/day-select.model';

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-empty-function */
export interface ProgrammaticCalendarEvent {
    value: Date[];
    selectedDatesLengthPerWeekday: Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'>;
}

export const PROGRAMMATIC_CALENDAR_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InvianProgrammaticCalendarComponent),
    multi: true,
};

@Component({
    selector: 'invian-programmatic-calendar',
    templateUrl: './programmatic-calendar.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianDatesPipe,
        MatTooltipModule,
        MatRippleModule,
        NgClass,
    ],
    providers: [PROGRAMMATIC_CALENDAR_VALUE_ACCESSOR],
})
export class InvianProgrammaticCalendarComponent implements ControlValueAccessor, OnInit, AfterViewInit, OnChanges {
    private readonly weekdaysPerNumberDay = getWeekDays();

    private internalDisabled = signal(false);

    //Public properties

    // Outputs
    protected readonly selectionChange = output<ProgrammaticCalendarEvent>();

    public allDays = getWeekDays();
    public currentShowedDate = signal<Date>(new Date());

    // Inputs
    public disabled = input<boolean, boolean>(false, { transform: booleanAttribute });
    public excludeWeekdays = input<Set<Weekdays>, Weekdays[]>(new Set<Weekdays>(), {
        transform: (value: Weekdays[]) => new Set<Weekdays>(value),
    });
    public excludeDates = input<Set<string>, Date[]>(new Set<string>(), {
        transform: (value: Date[]) => new Set<string>(value.map((date) => Dates.format(date, DateFormat.DATE_01))),
    });

    public isDisabled = computed(() => this.disabled() || this.internalDisabled());
    public maxDate = input.required<Date>();
    public minDate = input.required<Date>();
    public restoreScroll = input<Subject<void>>(new Subject());

    onModelChange: any = () => {};
    public onModelTouched: any = () => {};
    public readonly = input<boolean, boolean>(false, { transform: booleanAttribute });

    public eachDate = computed(() =>
        eachDayOfInterval({
            start: startOfWeek(startOfMonth(this.minDate()), {
                weekStartsOn: getWeekdayIndex(this.weekdaysPerNumberDay[0]),
            }),
            end: endOfWeek(endOfMonth(this.maxDate()), {
                weekStartsOn: getWeekdayIndex(this.weekdaysPerNumberDay[0]),
            }),
        }).map((date) => Dates.format(date, DateFormat.DATE_01))
    );

    public viewingDates: Record<'firstDate' | 'lastDate', string> = {
        firstDate: '',
        lastDate: '',
    };

    /**
     *  Stores the relation between every week day with the amount of days that they have.
     * key: WeekDays - weekdays
     * value: {
     *    length: current amount of selected days on that weekday
     *    allDates: All the date types that belong to that weekday
     * }
     */
    public selectedDaysPerWeekday = signal<
        Record<
            Weekdays,
            {
                length: number;
                allDates: Date[];
            }
        >
    >(this.generateWeekdayKeyObject({ length: 0, allDates: [] }));

    /**
     * Stores the amount of days that can be selected in every weekday
     * key: Weekday: weekday
     * value: number - Total of days that can be selected on that weekday
     */
    public totalDaysPerWeekday = computed<Record<Weekdays, number>>(() => {
        const dd: Record<Weekdays, number> = {
            [Weekdays.SUN]: 0,
            [Weekdays.MON]: 0,
            [Weekdays.TUE]: 0,
            [Weekdays.WED]: 0,
            [Weekdays.THU]: 0,
            [Weekdays.FRI]: 0,
            [Weekdays.SAT]: 0,
        };

        const totalDays = differenceInDays(this.maxDate(), this.minDate()) + 1;
        const startDay = getDay(this.minDate());

        const eachDay = eachDayOfInterval({
            start: this.minDate(),
            end: this.maxDate(),
        });

        const fullWeeks = Math.floor(totalDays / 7);
        const remainingDays = totalDays % 7;

        const excludeWeekdays = this.excludeWeekdays();

        Object.keys(dd).forEach((day) => {
            if (this.excludeWeekdays().has(day as Weekdays)) return;

            const filteredDays = eachDay
                .filter((date) => getDay(date) === getWeekdayIndex(day as Weekdays))
                .map((date) => Dates.format(date, DateFormat.DATE_01));

            if (this.isDateSubsetByDay(filteredDays, Array.from(this.excludeDates()))) {
                excludeWeekdays.add(day as Weekdays);
                return;
            }

            dd[day as Weekdays] = fullWeeks;
        });

        for (let i = 0; i < remainingDays; i++) {
            const dayIndex = (startDay + i) % 7;
            const dayName = Object.keys(dd)[dayIndex];
            if (excludeWeekdays.has(dayName as Weekdays)) continue;
            dd[dayName as Weekdays]++;
        }
        return dd;
    });

    public computedExcludeDaysweek = computed(() => {
        const currentExcludeWeekdays = new Set(this.excludeWeekdays());
        Object.entries(this.selectedDaysPerWeekday()).forEach(([key, value]) => {
            if (currentExcludeWeekdays.has(key as Weekdays)) {
                return;
            }

            if (
                this.isDateSubsetByDay(
                    value.allDates.map((date) => Dates.format(date, DateFormat.DATE_01)),
                    Array.from(this.excludeDates())
                )
            ) {
                currentExcludeWeekdays.add(key as Weekdays);
            }
        });

        return currentExcludeWeekdays;
    });

    @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;
    private currentScroll = 0;
    /**
     * Selected days on the calendar with DateFormat.DATE_01
     */
    public value = signal<Set<string>>(new Set<string>());

    constructor(
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService
    ) {}

    private addSmoothScroll(): void {
        const container = this.scrollContainer.nativeElement;

        container.addEventListener('wheel', (event: any) => {
            event.preventDefault();
            this.handleScroll(event.deltaY);
        });
    }

    private handleScroll(direction: number, rowsToMove = 1): void {
        const scrollAmount = rowsToMove * (25 + 4);
        const maxScroll = (Math.floor(this.eachDate().length / 7) - 6) * scrollAmount;

        if (direction > 0) {
            this.currentScroll += scrollAmount;

            if (this.currentScroll > maxScroll) {
                this.currentScroll = maxScroll;
            } else {
                this.moveWeeks(rowsToMove);
            }
        } else {
            this.currentScroll -= scrollAmount;

            if (this.currentScroll < 0) {
                this.currentScroll = 0;
            } else {
                this.moveWeeks(-rowsToMove);
            }
        }

        this.scrollContainer.nativeElement.scrollTo({
            top: this.currentScroll,
            behavior: 'smooth',
        });
    }

    public belongsToAnExcludeWeekday(stringifiedDate: string): boolean {
        const date = new Date(stringifiedDate + DateFormat.START_HOUR);

        return this.excludeWeekdays().has(getWeekDayFromDate(date));
    }

    public copy(): void {
        this.clipboard.copy(Array.from(this.value()).join(';'));
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public isHigher(value: string | Date, comparedTo: string | Date, inclusive = false): boolean {
        let valueD = value;
        let comparedToD = comparedTo;

        if (typeof value === 'string') {
            valueD = new Date(Dates.startOrEnd('start', value));
        }

        if (typeof comparedTo === 'string') {
            comparedToD = new Date(Dates.startOrEnd('start', comparedTo));
        }

        if (!isValid(valueD) || !isValid(comparedToD)) return false;

        valueD = startOfDay(valueD as Date);
        comparedToD = startOfDay(comparedToD as Date);

        if (inclusive) {
            return !isBefore(valueD, comparedToD);
        }

        return isAfter(valueD, comparedToD);
    }

    public isLower(value: string | Date, comparedTo: string | Date, inclusive = false): boolean {
        let valueD = value;
        let comparedToD = comparedTo;

        if (typeof value === 'string') {
            valueD = new Date(Dates.startOrEnd('start', value));
        }

        if (typeof comparedTo === 'string') {
            comparedToD = new Date(Dates.startOrEnd('start', comparedTo));
        }

        if (!isValid(valueD) || !isValid(comparedToD)) return false;

        valueD = startOfDay(valueD as Date);
        comparedToD = startOfDay(comparedToD as Date);

        if (inclusive) {
            return !isAfter(valueD, comparedToD);
        }

        return isBefore(valueD, comparedToD);
    }

    public isSelected(date: string): boolean {
        return this.value().has(Dates.format(date, DateFormat.DATE_01));
    }

    public ngOnInit(): void {
        this.viewingDates = {
            firstDate: this.eachDate()[0],
            lastDate: Dates.format(
                subDays(addWeeks(new Date(this.eachDate()[0] + DateFormat.START_HOUR), 6), 1),
                DateFormat.DATE_01
            ),
        };

        this.currentShowedDate.update(() => addWeeks(new Date(this.viewingDates.firstDate + DateFormat.START_HOUR), 1));

        this.restoreScroll().subscribe({
            next: () => {
                this.currentScroll = 0;

                this.viewingDates = {
                    firstDate: this.eachDate()[0],
                    lastDate: Dates.format(
                        subDays(addWeeks(new Date(this.eachDate()[0] + DateFormat.START_HOUR), 6), 1),
                        DateFormat.DATE_01
                    ),
                };

                this.currentShowedDate.update(() =>
                    addWeeks(new Date(this.viewingDates.firstDate + DateFormat.START_HOUR), 3)
                );
            },
        });
    }

    public ngOnChanges(changes: SimpleChanges): void {
        if (changes['minDate']?.currentValue || changes['maxDate']?.currentValue) {
            if (this.value() && this.value().size > 0) return;
            this.handleChangeCustomValue();
        }
    }

    private handleChangeCustomValue(): void {
        const setDates = Array.from(this.value());

        if (setDates && setDates.length > 0) {
            const customDates = setDates.map((value: string) => {
                return new Date(Dates.startOrEnd('start', value));
            });
            this.initValue(customDates);
            return;
        }
        const eachDate = eachDayOfInterval({ start: startOfDay(this.minDate()), end: startOfDay(this.maxDate()) });

        this.initValue(eachDate);
    }

    ngAfterViewInit(): void {
        this.addSmoothScroll();
    }

    public async paste(): Promise<void> {
        try {
            const text = await navigator.clipboard.readText();
            const splitted = text.split(';');

            if (splitted.length === 0) {
                return;
            }

            if (splitted.some((date) => !isValid(new Date(date)))) {
                this.invianMessages.error('copy_to_clipboard.errors.invalid');
                return;
            }

            const parsedDates = splitted.filter(
                (date) =>
                    !this.isLower(date, this.minDate()) &&
                    !this.isHigher(date, this.maxDate()) &&
                    !this.belongsToAnExcludeWeekday(date)
            );

            if (isEqual(parsedDates, Array.from(this.value()))) {
                return;
            }

            this.value.update(() => {
                return new Set(parsedDates);
            });

            this.initSelectedDaysPerWeekday();

            this.emitChange();
            this.invianMessages.success('copy_to_clipboard.pasted');
        } catch (e: unknown) {
            if (e instanceof DOMException) {
                switch (e.name) {
                    case 'SecurityError':
                        this.invianMessages.error('copy_to_clipboard.errors.security');
                        break;
                    case 'NotAllowedError':
                        this.invianMessages.error('copy_to_clipboard.errors.not_allowed');
                        break;
                    case 'NotFoundError':
                        this.invianMessages.error('copy_to_clipboard.errors.not_found');
                        break;
                }
            }
        }
    }

    public registerOnChange(fn: any): void {
        this.onModelChange = fn;
    }

    public registerOnTouched(fn: any): void {
        this.onModelTouched = fn;
    }

    public selectDate(date: string): void {
        if (this.readonly()) return;
        const newValue = cloneDeep(this.value());

        let isDeleting = false;
        if (this.isSelected(date)) {
            newValue.delete(date);
            isDeleting = true;
        } else {
            newValue.add(date);
        }

        this.selectedDaysPerWeekday.update((value) => {
            const d = new Date(date + DateFormat.START_HOUR);
            const newValue = { ...value };
            const key = getWeekDayFromDate(d);

            newValue[key].length = isDeleting ? newValue[key].length - 1 : newValue[key].length + 1;
            return newValue;
        });

        this.value.update(() => {
            return newValue;
        });

        this.emitChange();
    }

    public isTheLastSelectedWeekday(weekday: Weekdays): boolean {
        const picked = pickBy(this.selectedDaysPerWeekday(), (value) => value.length > 0);

        if (Object.keys(picked).length > 1) return false;

        return Object.keys(picked)[0] === weekday;
    }

    public selectWeekDay(day: Weekdays): void {
        if (this.readonly()) return;
        if (this.isTheLastSelectedWeekday(day)) return;

        const currentValue = this.value();

        const dates = this.selectedDaysPerWeekday()[day].allDates;

        let isDeactivating = false;
        const stringifiedDates = dates
            .map((date) => Dates.format(date, DateFormat.DATE_01))
            .filter((date) => !this.excludeDates().has(date));

        //Deactive all dates of that weekday
        if (stringifiedDates.every((date) => currentValue.has(date))) {
            stringifiedDates.forEach((date) => {
                currentValue.delete(date);
            });
            isDeactivating = true;
        }
        //Active all dates of that weekday
        else {
            stringifiedDates.forEach((date) => {
                currentValue.add(date);
            });
        }

        this.selectedDaysPerWeekday.update((value) => {
            const newValue = { ...value };
            newValue[day].length = isDeactivating ? 0 : dates.length;
            return newValue;
        });

        this.value.update(() => {
            return currentValue;
        });

        this.emitChange();
    }

    public setDisabledState(isDisabled: boolean): void {
        this.internalDisabled.set(isDisabled);
    }

    public writeValue(value: any): void {
        this.value.update(() => new Set(value));
        this.handleChangeCustomValue();
    }

    private emitChange(): void {
        const obj: Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'> = new Map<
            Weekdays,
            'total' | 'partial' | 'none' | 'disabled'
        >();

        Object.entries(this.selectedDaysPerWeekday()).forEach(([key, value]) => {
            let type: 'total' | 'partial' | 'none' | 'disabled' = 'disabled';

            if (value.length === value.allDates.length) {
                type = 'total';
            }

            if (value.length > 0 && value.length < value.allDates.length) {
                type = 'partial';
            }

            if (value.length === 0) {
                type = 'none';
            }

            obj.set(key as Weekdays, type);
        });

        this.selectionChange.emit({
            value: Array.from(this.value()).map((date) => new Date(date + DateFormat.START_HOUR)),
            selectedDatesLengthPerWeekday: obj,
        });

        this.onModelChange(Array.from(this.value()));

        this.onModelTouched();
    }

    private generateWeekdayKeyObject<T>(value: T): Record<Weekdays, T> {
        const obj: any = {};

        this.weekdaysPerNumberDay.forEach((day) => {
            obj[day] = value;
        });
        return obj;
    }

    /**
     * Init the @see selectedDaysPerWeekday property
     * @param eachDate : Days between min date and max date
     */
    private initSelectedDaysPerWeekday(): void {
        const days: Record<
            Weekdays,
            {
                length: number;
                allDates: Date[];
            }
        > = this.generateWeekdayKeyObject({
            length: 0,
            allDates: [],
        });

        const includeWeekdays = difference(this.weekdaysPerNumberDay, Array.from(this.excludeWeekdays()));

        const obj = getDatesFromWeekdays(this.minDate(), this.maxDate(), includeWeekdays);

        Object.keys(obj).forEach((day) => {
            days[day as Weekdays] = {
                length: 0,
                allDates: obj[day as Weekdays],
            };
        });

        Array.from(this.value()).map((date) => {
            const weekday = getWeekDayFromDate(new Date(date + DateFormat.START_HOUR));
            days[weekday].length = days[weekday].length + 1;
        });

        this.selectedDaysPerWeekday.set(days);
    }

    /**
     * Add as a value every day between the min and max date, except the excludeWeekdays
     * @param eachDate : Date[] - Array of each date between the minDate and the maxDate
     */
    private initValue(eachDate: Date[]): void {
        this.value.set(
            new Set(
                eachDate
                    .filter((date) => {
                        return (
                            !this.belongsToAnExcludeWeekday(Dates.format(date, DateFormat.DATE_01)) &&
                            !this.excludeDates().has(Dates.format(date, DateFormat.DATE_01))
                        );
                    })
                    .map((date) => Dates.format(date, DateFormat.DATE_01))
            )
        );

        this.initSelectedDaysPerWeekday();
    }

    public goToPreviousMonth(): void {
        if (this.isLower(this.viewingDates.firstDate, this.eachDate()[0])) {
            return;
        }
        const firstDate = new Date(this.viewingDates.firstDate + DateFormat.START_HOUR);
        const firstPossibleDate = new Date(this.eachDate()[0] + DateFormat.START_HOUR);
        const nextFirstDate = subWeeks(firstDate, 4);

        let weeksToMove = 0;

        if (isBefore(nextFirstDate, firstPossibleDate)) {
            weeksToMove = Math.floor(differenceInDays(firstPossibleDate, firstDate) / 7);
        }

        weeksToMove = 4;

        this.handleScroll(-1, weeksToMove);
    }

    public moveWeeks(value: number) {
        if (value > 0) {
            const firstDate = Dates.format(
                addWeeks(new Date(this.viewingDates.firstDate + DateFormat.START_HOUR), value),
                DateFormat.DATE_01
            );

            const lastDate = Dates.format(
                addWeeks(new Date(this.viewingDates.lastDate + DateFormat.START_HOUR), value),
                DateFormat.DATE_01
            );

            set(this.viewingDates, 'firstDate', firstDate);

            set(this.viewingDates, 'lastDate', lastDate);
        } else {
            const firstDate = Dates.format(
                subWeeks(new Date(this.viewingDates.firstDate + DateFormat.START_HOUR), Math.abs(value)),
                DateFormat.DATE_01
            );

            const lastDate = Dates.format(
                subWeeks(new Date(this.viewingDates.lastDate + DateFormat.START_HOUR), Math.abs(value)),
                DateFormat.DATE_01
            );

            set(this.viewingDates, 'firstDate', firstDate);

            set(this.viewingDates, 'lastDate', lastDate);
        }

        this.viewingDates = cloneDeep(this.viewingDates);

        this.currentShowedDate.update(() => addWeeks(new Date(this.viewingDates.firstDate + DateFormat.START_HOUR), 3));
    }

    public goToNextMonth(): void {
        if (this.isHigher(this.viewingDates.lastDate, this.eachDate()[this.eachDate().length - 1])) {
            return;
        }
        const lastDate = new Date(this.viewingDates.lastDate + DateFormat.START_HOUR);
        const lastPossibleDate = new Date(this.eachDate()[this.eachDate().length - 1] + DateFormat.START_HOUR);
        const nexLastDate = addWeeks(lastDate, 4);

        let weeksToMove = 0;

        if (isAfter(nexLastDate, lastPossibleDate)) {
            weeksToMove = Math.floor(differenceInDays(nexLastDate, lastDate) / 7);
        }

        weeksToMove = 4;

        this.handleScroll(1, weeksToMove);
    }

    public isDateSubsetByDay(datesA: string[], datesB: string[]): boolean {
        return datesA.every((d1) => datesB.some((d2) => d1 === d2));
    }
}
