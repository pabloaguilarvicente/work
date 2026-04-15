/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { DatePipe, LowerCasePipe, NgClass, NgStyle } from '@angular/common';
import {
    Component,
    computed,
    effect,
    input,
    LOCALE_ID,
    OnChanges,
    OnDestroy,
    output,
    Signal,
    signal,
    SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRipple } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { provideCalendar } from '@core/calendar/calendar.provider';
import {
    getDateFromWeek,
    getWeekDayFromDate,
    getWeekdayIndex,
    getWeekDays,
    stringToWeekDayAbbr,
    Weekdays,
    weekdayToTranslation,
} from '@invian/components/day-selector/day-select.model';
import {
    computeExcludedTimes,
    convertEventsToSegmentData,
    isCalendarEvents,
    parseEndHour,
    splitIntoAllowedIntervals,
} from '@invian/components/programmatic-times/programmatic-times.helper';
import { COLORS, generateRandomColor, getContrastingColor } from '@invian/pipes/contrast-color/color.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ArtSchedule } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { mapFullExcludedTimes } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/mapper/art-scheduler.mapper';
import { Hour, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import {
    CalendarEvent,
    CalendarEventTimesChangedEvent,
    CalendarModule,
    CalendarWeekViewAllDayEvent,
} from 'angular-calendar';
import { compareAsc, endOfHour, format, isAfter, isBefore, isEqual, isSameDay, setHours, startOfHour } from 'date-fns';
import { cloneDeep, groupBy, isNil, isUndefined, keyBy, keys, isEqual as lodashIsEqual } from 'lodash';
import { filter, fromEvent, Subject, takeUntil } from 'rxjs';

export interface ProgrammaticTimeSegmentData {
    id: number;
    name: string;
    scheduleDays?: Pick<ScheduleDay, 'day' | 'hours'>[];
}

@Component({
    selector: 'invian-programmatic-times',
    templateUrl: './programmatic-times.component.html',
    imports: [
        NgStyle,
        NgClass,
        DatePipe,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatSelectModule,
        MatRipple,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianDatesPipe,
        CalendarModule,
    ],
    providers: [provideCalendar()],
})
export class ProgrammaticTimesComponent implements OnChanges, OnDestroy {
    public calendarOptions: any = computed(() => {
        let dayEndHour: number | undefined = undefined;
        let dayStartHour: number | undefined = undefined;
        const excludeDays = new Set<number>([0, 1, 2, 3, 4, 5, 6]);
        const weekdays = getWeekDays();

        this.dayConfig()?.forEach((day) => {
            if (day.day && this.outOfRange()) {
                const weekday = stringToWeekDayAbbr(day.day);

                if (!weekday || this.outOfRange()!.has(weekday)) {
                    return;
                }
            }

            if (day.hours) {
                const { start, end } = Dates.getLimitHours(day.hours);
                const thisDayStartHour = Number(start.split(':')[0]);

                const [h, m, s] = end.split(':').map(Number);
                let thisDayEndHour = 0;

                if (m === 59 && s === 59) {
                    thisDayEndHour = h;
                } else if (m >= 30) {
                    thisDayEndHour = h + 1;
                } else {
                    thisDayEndHour = h - 1;
                }

                if (isUndefined(dayStartHour)) {
                    dayStartHour = thisDayStartHour;
                } else {
                    dayStartHour = Math.min(dayStartHour, thisDayStartHour);
                }
                if (isUndefined(dayEndHour)) {
                    dayEndHour = thisDayEndHour;
                } else {
                    dayEndHour = Math.max(dayEndHour, thisDayEndHour);
                }
            }
            if (day.day) {
                const weekday = stringToWeekDayAbbr(day.day);
                if (weekday) {
                    excludeDays.delete(getWeekdayIndex(weekday));
                }
            }
        });

        return {
            hourSegments: 1,
            resizeCursors: {
                leftOrRight: true,
            },
            dayEndHour,
            dayStartHour,
            excludeDays: Array.from(excludeDays),
            hourSegmentHeight: 30,
            locale: LOCALE_ID,
            weekStartsOn: getWeekdayIndex(weekdays[0]),
        };
    });

    public selectorsDatasource = computed(() => {
        const times = new Array<number>(this.calendarOptions().dayEndHour - this.calendarOptions().dayStartHour + 1)
            .fill(0)
            .map((_, index) => index + this.calendarOptions().dayStartHour)
            .map((hour) => {
                return {
                    label: `${String(hour).padStart(2, '0')}:00`,
                    value: hour,
                };
            });

        const days = getWeekDays()
            .filter((day) => !this.calendarOptions().excludeDays.includes(getWeekdayIndex(day)))
            .map((day) => {
                return {
                    value: day,
                    label: weekdayToTranslation(day),
                };
            });

        return {
            times,
            days,
        };
    });

    /** Relation between color and the object */
    public readonly colorMap: Signal<Map<number, string>> = computed(() => {
        const colorMap = new Map<number, string>();
        this.segmentData()?.forEach((obj, index) => {
            const newColor = COLORS[index];
            if (newColor) {
                colorMap.set(obj.id, newColor);
                return;
            }
            // If no color is found in the array, generate a random color
            colorMap.set(
                obj.id,
                generateRandomColor({ mode: this.themeService.isDarkTheme ? 'dark' : 'light', seed: obj.id })
            );
        });
        return colorMap;
    });

    public excludedTimesPerWeekday: Map<Weekdays, Hour[]> = new Map<Weekdays, Hour[]>();

    public addingForm = new FormGroup({
        meta: new FormControl<ProgrammaticTimeSegmentData[] | null>(null, [Validators.required]),
        days: new FormControl<Weekdays[] | null>(null, [Validators.required]),
        times: new FormControl<number[] | null>(null, [Validators.required]),
    });

    /* Events to be shown on the calendar  */
    protected events = signal<CalendarEvent<ProgrammaticTimeSegmentData>[]>([]);

    public mouseOver?: {
        start: string;
        id: number;
    };

    public legendOver?: number;

    /** Current date shown in the calendar */
    public viewDate: Date = new Date();

    /** Subject used to refresh the calendar view */
    public readonly refresh = new Subject<void>();

    /** Input for configuring visible days and time ranges */
    public readonly dayConfig = input<Partial<ScheduleDay>[]>();

    public hasChanges = computed(() => {
        return this.eventStack().length > 0;
    });

    /** Input for objects shown in each segment, each with an id, name, and color */
    public readonly segmentData = input<ProgrammaticTimeSegmentData[]>();

    public readonly outOfRange = input<Set<Weekdays>>();

    /** Stack for undo functionality */
    public readonly eventStack = signal<CalendarEvent<ProgrammaticTimeSegmentData>[][]>([]);

    public error = computed(() => {
        if (this.events().length === 0 || this.events().length < (this.segmentData() ?? [])?.length) {
            return 'programmatic.not_enough_events';
        } else {
            const grouped = groupBy(this.events(), 'meta.id');
            const keys = Object.keys(grouped)
                .map((key) => Number(key))
                .filter((key) => !isNaN(key));

            if (keys.length !== this.segmentData()?.length) {
                return 'programmatic.not_enough_events';
            }
        }
        return '';
    });

    public readonly disabled = input<boolean>(false);

    public ptCancel = output();
    public ptSave = output<Pick<ArtSchedule, 'id' | 'days' | 'times'>[]>();
    private onDestroy = new Subject<void>();

    constructor(
        private invianMessages: InvianMessagesService,
        private themeService: ThemeService,
        private clipboard: Clipboard,
        private translateService: TranslateService
    ) {
        const keyDown$ = fromEvent<KeyboardEvent>(document, 'keydown');

        // Delete
        keyDown$
            .pipe(
                takeUntil(this.onDestroy),
                filter((e) => e.key === 'Delete')
            )
            .subscribe(() => this.deleteProgrammaticTime());

        // Ctrl+Z
        keyDown$
            .pipe(
                takeUntil(this.onDestroy),
                filter((e) => e.ctrlKey && e.key.toLowerCase() === 'z')
            )
            .subscribe(() => this.undo());

        // Ctrl+C
        keyDown$
            .pipe(
                takeUntil(this.onDestroy),
                filter((e) => e.ctrlKey && e.key.toLowerCase() === 'c')
            )
            .subscribe(() => this.copyData());

        // Ctrl+V
        keyDown$
            .pipe(
                takeUntil(this.onDestroy),
                filter((e) => e.ctrlKey && e.key.toLowerCase() === 'v')
            )
            .subscribe(() => this.pasteData());

        effect(
            () => {
                const data = this.segmentData();
                if (data) {
                    const newEvents = this.calculateEvents(data);
                    this.events.set(newEvents);
                }
            },
            {
                allowSignalWrites: true,
            }
        );

        effect(
            () => {
                const dataSource = this.segmentData();
                this.addingForm.patchValue({ meta: dataSource });
            },
            {
                allowSignalWrites: true,
            }
        );
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['segmentData']?.currentValue) {
            this.eventStack.set([]);
        }

        if (changes['disabled']) {
            if (this.disabled()) {
                this.addingForm.disable();
                return;
            }
            this.addingForm.enable();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    /**
     * When the user hovers over a legend item
     */
    public onLegendItemOver(id: number): void {
        this.legendOver = id;
    }

    /**
     * When the user leaves a legend item
     */
    public onLegendItemLeave(): void {
        this.legendOver = undefined;
    }

    /**
     *  When the user hovers over an event
     * @param event : CalendarWeekViewAllDayEvent - Calendar event data
     * @returns
     */
    public onMouseOverEvent(event: CalendarWeekViewAllDayEvent): void {
        if (!isNil(event.event.meta?.id)) {
            this.mouseOver = {
                start: Dates.format(event.event.start, DateFormat.DATETIME_01),
                id: event.event.meta.id,
            };
            return;
        }
        this.mouseOver = undefined;
    }

    /**
     * Handle the delete event
     */
    public deleteProgrammaticTime(): void {
        if (!this.mouseOver) return;
        this.pushToHistory();
        const events = this.events().filter((event: CalendarEvent) => {
            return (
                !event.meta?.id ||
                event.meta.id !== this.mouseOver?.id ||
                Dates.format(event.start, DateFormat.DATETIME_01) !== this.mouseOver?.start
            );
        });
        this.events.set(events);
        this.refresh.next();
        this.mouseOver = undefined;
    }

    public onMouseLeaveEvent(): void {
        this.mouseOver = undefined;
    }

    private getTooltip(start: Date, end: Date, obj?: ProgrammaticTimeSegmentData): string | undefined {
        if (!obj) return undefined;
        const weekday = weekdayToTranslation(getWeekDayFromDate(start));
        return `${obj.name}</br>${this.translateService.instant(weekday)} | ${Dates.format(start, 'HH:mm:ss')} - ${Dates.format(end, 'HH:mm:ss')}`;
    }

    private createEvent(
        start: Date,
        end: Date,
        obj?: ProgrammaticTimeSegmentData
    ): CalendarEvent<ProgrammaticTimeSegmentData> {
        const tooltip = this.getTooltip(start, end, obj);
        return {
            start,
            end,
            title: tooltip ?? '',
            color: {
                primary: obj ? this.colorMap().get(obj.id) || '#000' : '#EEE',
                secondary: obj ? this.colorMap().get(obj.id) || '#000' : '#DDD',
                secondaryText: obj ? getContrastingColor(this.colorMap().get(obj.id) || '#000') : undefined,
            },
            meta: obj,
            resizable: {
                beforeStart: !isNil(obj),
                afterEnd: !isNil(obj),
            },
        };
    }

    public calculateEvents(data?: ProgrammaticTimeSegmentData[]): CalendarEvent<ProgrammaticTimeSegmentData>[] {
        if (!data) return [];
        const events: CalendarEvent<ProgrammaticTimeSegmentData>[] = [];

        const scheduleDays = this.dayConfig();

        if (!scheduleDays || scheduleDays.length === 0) return [];
        const excludedTimes = mapFullExcludedTimes(scheduleDays);
        scheduleDays?.forEach((day) => {
            if (!day.day) return;
            const abbr = stringToWeekDayAbbr(day.day);
            if (!abbr) return;
            const excludedTimesThisDay = computeExcludedTimes(excludedTimes[abbr], this.calendarOptions());

            if (abbr === null) return;
            this.excludedTimesPerWeekday.set(abbr, excludedTimesThisDay);
            excludedTimesThisDay.forEach((range) => {
                const start = getDateFromWeek(
                    day.day!,
                    Dates.roundToNearestHour(range.start)!,
                    this.calendarOptions().weekStartsOn
                );
                const end = getDateFromWeek(day.day!, range.end, this.calendarOptions().weekStartsOn);
                if (!start || !end) {
                    return;
                }

                events.push(this.createEvent(start, parseEndHour(end)));
            });
        });

        data.forEach((obj) => {
            const customScheduleDays = obj.scheduleDays ?? scheduleDays;

            customScheduleDays.forEach((day) => {
                const dayNumber = getWeekdayIndex(stringToWeekDayAbbr(day.day!)!);

                if (this.calendarOptions().excludeDays.includes(dayNumber)) {
                    return;
                }

                day.hours?.forEach((hour) => {
                    const start = getDateFromWeek(day.day!, hour.start, this.calendarOptions().weekStartsOn);

                    const end = getDateFromWeek(day.day!, hour.end, this.calendarOptions().weekStartsOn);

                    if (!start || !end) {
                        return;
                    }

                    const trimStart =
                        start.getHours() >= this.calendarOptions().dayStartHour
                            ? start
                            : startOfHour(setHours(start, this.calendarOptions().dayStartHour));
                    const trimEnd =
                        end.getHours() <= this.calendarOptions().dayEndHour
                            ? end
                            : endOfHour(setHours(end, this.calendarOptions().dayEndHour));

                    const segments = splitIntoAllowedIntervals(
                        trimStart,
                        trimEnd,
                        this.excludedTimesPerWeekday.get(stringToWeekDayAbbr(day.day!)!) ?? []
                    );

                    segments.forEach((segment) => {
                        events.push(this.createEvent(segment[0], parseEndHour(segment[1]), obj));
                    });
                });
            });
        });
        events.sort((a, b) => {
            return compareAsc(a.start, b.start);
        });

        return events;
    }

    public onClearAll(): void {
        this.eventStack.set([]);
        this.events.set(this.events().filter((e) => !e.meta?.id));
    }

    public onCancel(): void {
        this.ptCancel.emit();
        this.eventStack.set([]);
        this.events.set(this.calculateEvents(this.segmentData()));
    }

    public onSelectionChange(e: any, value: string): void {
        const clicked = e.source.selected?.find((opt: any) => {
            return opt.value === 'SELECT_ALL_VALUE';
        });

        if (!clicked) {
            return;
        }
        if (value === 'meta') {
            if (this.isAllSelected('meta')) {
                this.addingForm.patchValue({ meta: [] });
            } else {
                this.addingForm.patchValue({ meta: this.segmentData() });
            }
        }

        if (value === 'days') {
            if (this.isAllSelected('days')) {
                this.addingForm.patchValue({ days: [] });
            } else {
                this.addingForm.patchValue({ days: this.selectorsDatasource().days.map((d) => d.value) });
            }
        }

        if (value === 'times') {
            if (this.isAllSelected('times')) {
                this.addingForm.patchValue({ times: [] });
            } else {
                this.addingForm.patchValue({ times: this.selectorsDatasource().times.map((d) => d.value) });
            }
        }
    }

    public isAllSelected(key: string): boolean {
        const values = (this.addingForm.value as any)?.[key]?.filter((v: any) => v !== 'SELECT_ALL_VALUE');
        switch (key) {
            case 'meta':
                return (values?.length ?? 0) === this.segmentData()?.length;
            case 'days':
                return (values?.length ?? 0) === this.selectorsDatasource().days.length;
            case 'times':
                return (values?.length ?? 0) === this.selectorsDatasource().times.length;
        }
        return false;
    }

    public onAddEvent(): void {
        const { meta, days, times } = this.addingForm.value;

        if (!meta || !days || !times) {
            return;
        }

        const realTimes: Hour[] = Numbers.groupConsecutiveNumbers(times).map((value) => {
            return {
                start: `${String(value.start).padStart(2, '0')}:00:00`,
                end: `${String(value.end).padStart(2, '0')}:59:59`,
            };
        });

        let changeMade = false;
        let newEvents: CalendarEvent<ProgrammaticTimeSegmentData>[] = cloneDeep(this.events());
        const today = Dates.format(new Date(), DateFormat.DATE_01);
        days.forEach((day) => {
            const realTimesWithoutDisabledSegments: Hour[] = [];
            realTimes.forEach((range) => {
                const unallowed = this.excludedTimesPerWeekday.get(day) ?? [];

                const rangeDates = {
                    start: new Date(today + ' ' + range.start),
                    end: new Date(today + ' ' + range.end),
                };
                const segments = splitIntoAllowedIntervals(
                    new Date(rangeDates.start),
                    new Date(rangeDates.end),
                    unallowed
                );
                segments.forEach((segment) => {
                    realTimesWithoutDisabledSegments.push({
                        start: Dates.format(segment[0], DateFormat.HOUR_01),
                        end: Dates.format(segment[1], DateFormat.HOUR_01),
                    });
                });
            });

            realTimesWithoutDisabledSegments.forEach((time) => {
                // See if there are events between the current range and remove them
                meta.forEach((obj) => {
                    if (!obj.id) return;

                    const events = this.getEvents(day, obj.id);

                    let start: Date | null = getDateFromWeek(day, time.start, this.calendarOptions().weekStartsOn);
                    let end: Date | null = getDateFromWeek(day, time.end, this.calendarOptions().weekStartsOn);
                    if (!start || !end) {
                        return;
                    }
                    const collidingEvents = events.filter((event) => {
                        return !isBefore(event.end!, start!) && !isAfter(event.start!, end!);
                    });

                    // Colliding with itself
                    if (
                        collidingEvents.length === 1 &&
                        !isBefore(collidingEvents[0].end!, end) &&
                        !isAfter(collidingEvents[0].start, start)
                    ) {
                        return;
                    }

                    if (collidingEvents.length > 0) {
                        start = new Date(
                            Math.min(...collidingEvents.map((event) => event.start.getTime()), start.getTime())
                        );
                        end = new Date(
                            Math.max(...collidingEvents.map((event) => event.end!.getTime()), end.getTime())
                        );

                        if (!start || !end) return;

                        const filtered = newEvents.filter((event) => {
                            const isInside =
                                !isBefore(event.start, start!) &&
                                !isAfter(event.end!, end!) &&
                                event.meta?.id === obj.id &&
                                getWeekDayFromDate(event.start) === day;
                            return !isInside;
                        });
                        newEvents = [...filtered, this.createEvent(start, end, obj)];
                        changeMade = true;
                        return;
                    }
                    newEvents.push(this.createEvent(start, end, obj));
                    changeMade = true;
                });
            });
        });

        if (!changeMade || newEvents.length === 0) {
            this.invianMessages.error('nothing_change.label');
            this.addingForm.reset();
            return;
        }

        this.pushToHistory();
        this.events.update(() => {
            return cloneDeep(
                newEvents.sort((a, b) => {
                    return compareAsc(a.start, b.start);
                })
            );
        });
        this.refresh.next();
        this.addingForm.reset();
    }

    private getEvents(day: Weekdays, metaId?: number): CalendarEvent<ProgrammaticTimeSegmentData>[] {
        const scheduleDays = this.events().filter((event) => {
            return (
                (metaId ? event.meta?.id === metaId : true) &&
                getWeekDayFromDate(event.start).toString() === day.toString()
            );
        });
        if (!scheduleDays) {
            return [];
        }
        return scheduleDays;
    }

    /** Undo the last segment operation */
    public undo(): void {
        const stack = cloneDeep(this.eventStack());
        // There is not history
        if (stack.length === 0) {
            return;
        }
        // There is only one history, clear the stack

        const previous = stack.pop();
        this.eventStack.set(stack);
        if (previous) {
            this.events.set(previous);
            this.refresh.next();
        }
    }

    /**
     Push current segment state to the undo stack
     It always has to execute before updating the events
    */
    private pushToHistory(): void {
        const currentEvents = cloneDeep(this.events());

        this.eventStack.update((value) => {
            return [...value, currentEvents];
        });
    }

    public onEventTimesChanged(event: CalendarEventTimesChangedEvent): void {
        if (!isSameDay(event.newStart, event.event.start) || !isSameDay(event.newEnd!, event.event.end!)) {
            return;
        }

        if (this.includesNotAllowedTimes(cloneDeep(event.event), event.newStart, event.newEnd)) {
            return;
        }

        this.pushToHistory();
        this.mergeIfOccupied(cloneDeep(event));

        event.event.start = event.newStart;
        event.event.end = event.newEnd;
        event.event.title = this.getTooltip(event.newStart, event.newEnd!, event.event.meta) ?? '';
        this.refresh.next();
    }

    private setTime(date: Date, time: string): Date {
        const newDate = Dates.format(date, DateFormat.DATE_01);

        return new Date(`${newDate}T${time}`);
    }

    private includesNotAllowedTimes(event: CalendarEvent, newStart?: Date, newEnd?: Date): boolean {
        if (!newStart || !newEnd) {
            return false;
        }
        const excludeTimes = this.excludedTimesPerWeekday.get(getWeekDayFromDate(event.start)) ?? [];

        if (excludeTimes.length === 0) {
            return false;
        }

        return excludeTimes.some((time) => {
            const start = this.setTime(event.start, time.start);
            const end = this.setTime(event.end!, time.end);

            const newStartIsBetween = Dates.isBetweenDates(newStart, start, end, {
                inclusiveStart: true,
                inclusiveEnd: true,
            });

            const newEndIsBetween = Dates.isBetweenDates(newEnd, start, end, {
                inclusiveStart: true,
                inclusiveEnd: true,
            });

            return newStartIsBetween || newEndIsBetween;
        });
    }

    private isSameEvent(event1: CalendarEvent, event2: CalendarEvent): boolean {
        return (
            isEqual(event1.start, event2.start) &&
            isEqual(event1.end!, event2.end!) &&
            event1.meta?.id === event2.meta?.id
        );
    }

    private mergeIfOccupied(eventResize: CalendarEventTimesChangedEvent): void {
        let events = cloneDeep(this.events());
        const collidingEvents = events.filter((event) => {
            return (
                !isBefore(event.end!, eventResize.newStart!) &&
                !isAfter(event.start!, eventResize.newEnd!) &&
                event.meta?.id === eventResize.event.meta?.id
            );
        });

        if (collidingEvents.length <= 1) return;
        const minStart = new Date(Math.min(...collidingEvents.map((event) => event.start.getTime())));
        const maxEnd = new Date(Math.max(...collidingEvents.map((event) => event.end!.getTime())));

        events = events.filter((event) => {
            return !collidingEvents.some((collidingEvent) => {
                return this.isSameEvent(event, collidingEvent);
            });
        });

        events = [...events, this.createEvent(minStart, maxEnd, eventResize.event.meta)].sort((a, b) => {
            return compareAsc(a.start, b.start);
        });

        this.events.set(events);
    }

    /** Save current configuration combining segments and day/hour config */
    public onSave(): void {
        const result = this.groupEvents();

        this.eventStack.set([]);

        this.ptSave.emit(result);
    }

    public groupEvents(): Pick<ArtSchedule, 'id' | 'days' | 'times'>[] {
        const artsEvents = this.events().filter((event) => {
            return !isNil(event.meta?.id);
        });

        const groupedByEvent = groupBy(artsEvents, 'meta.id');
        const result: Pick<ArtSchedule, 'id' | 'days' | 'times'>[] = [];

        for (const value of Object.values(groupedByEvent)) {
            result.push(...this.groupEventsByWeekday(value));
        }
        return result;
    }

    private groupEventsByWeekday(events: CalendarEvent[]): Pick<ArtSchedule, 'id' | 'days' | 'times'>[] {
        const result: Pick<ArtSchedule, 'id' | 'days' | 'times'>[] = [];
        const groups: Record<string, Pick<ArtSchedule, 'id' | 'days' | 'times'>> = {};

        const sortedEvents = events.sort((a, b) => {
            return compareAsc(a.start, b.start);
        });

        for (const event of sortedEvents) {
            const id = event.meta.id;
            const startDate = new Date(event.start);
            const endDate = new Date(event.end!);
            const day = getWeekDayFromDate(event.start);
            const timeStart = format(startDate, 'HH:mm:ss');
            const timeEnd = format(endDate, 'HH:mm:ss');

            if (!groups[day]) {
                groups[day] = {
                    id: id,
                    days: [day],
                    times: [
                        {
                            start: timeStart,
                            end: timeEnd,
                        },
                    ],
                };
                continue;
            }

            groups[day].times.push({
                start: timeStart,
                end: timeEnd,
            });
        }

        const keys = Object.keys(groups);
        const resolvedKeys = new Set<string>();

        for (const key of keys) {
            if (resolvedKeys.has(key)) continue;
            const equalKeys = this.findEqualIn(key, groups, resolvedKeys);

            resolvedKeys.add(key);
            for (const equalKey of equalKeys) {
                resolvedKeys.add(equalKey);
            }
            result.push({
                id: groups[key].id,
                days: [...groups[key].days, ...equalKeys],
                times: groups[key].times,
            });
        }

        return result;
    }

    private findEqualIn(
        lookingFor: string,
        group: Record<string, Pick<ArtSchedule, 'id' | 'days' | 'times'>>,
        resolvedKeys: Set<string>
    ): string[] {
        const lookingForValue: Pick<ArtSchedule, 'id' | 'days' | 'times'> = group[lookingFor];
        const equalKeys: string[] = [];
        for (const [key, value] of Object.entries(group)) {
            if (key === lookingFor || resolvedKeys.has(key)) continue;
            if (value.times.length !== lookingForValue.times.length) continue;

            if (lodashIsEqual(value.times, lookingForValue.times)) {
                equalKeys.push(key);
            }
        }

        return equalKeys;
    }

    /** Copy current data into the clipboard */
    public copyData(): void {
        const currentEvents = cloneDeep(this.events());
        const result = this.clipboard.copy(
            JSON.stringify(
                currentEvents.filter((ev) => {
                    return !isNil(ev.meta);
                })
            )
        );
        if (result) {
            this.invianMessages.success('copy_to_clipboard.copied');
        }
    }

    /** Apply pasted data into the calendar */
    public async pasteData(): Promise<void> {
        try {
            const text = await navigator.clipboard.readText();
            try {
                const parsed = JSON.parse(text);
                if (!isCalendarEvents(parsed)) {
                    this.invianMessages.error('copy_to_clipboard.errors.invalid');
                    return;
                }

                const mapped = keyBy(this.segmentData(), 'id');

                const replacingMetas: Record<string, number> = {};

                // This face has no arts
                if (keys(mapped).length === 0) return;

                const dataExistingHere = (parsed as CalendarEvent<ProgrammaticTimeSegmentData>[])
                    .map((event) => {
                        if (replacingMetas[event.meta!.id.toString()]) {
                            return {
                                ...event,
                                meta: mapped[replacingMetas[event.meta!.id.toString()]],
                            };
                        }

                        const existsHere = mapped[event.meta!.id];
                        if (existsHere) {
                            replacingMetas[event.meta!.id.toString()] = event.meta!.id;
                            return event;
                        }
                        const pickedKey = keys(mapped).find((key) => {
                            if (replacingMetas[key]) return false;
                            return true;
                        });
                        // There is more arts copied than here
                        if (!pickedKey) return undefined;
                        replacingMetas[event.meta!.id.toString()] = Number(pickedKey);
                        return {
                            ...event,
                            meta: mapped[pickedKey],
                        };
                    })
                    .filter((event) => event !== undefined) as CalendarEvent<ProgrammaticTimeSegmentData>[];

                // Any of the copied arts it is not here
                if (dataExistingHere.length === 0) return;
                const segmentData = convertEventsToSegmentData(dataExistingHere);

                const generatedIds = segmentData.map((obj) => obj.id);

                const newEvents = this.calculateEvents([
                    ...(this.segmentData() ?? []).filter((obj) => !generatedIds.includes(obj.id)),
                    ...segmentData,
                ]);

                this.pushToHistory();
                this.events.set(newEvents);
            } catch (e) {
                console.error(e);
                this.invianMessages.error('copy_to_clipboard.errors.invalid');
            }

            this.refresh.next();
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
}
