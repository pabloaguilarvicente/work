/* eslint-disable @typescript-eslint/no-explicit-any */
import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { provideCalendar } from '@core/calendar/calendar.provider';
import { Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    SegmentRangeDialogComponent,
    SegmentRangeDialogRanges,
    SegmentRangeDialogResponse,
} from '@modules/admin/settings/general/schedules/schedules-details/segments/segment-range-dialog/segment-range-dialog.component';
import { getRelativeDate } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule } from '@ngx-translate/core';
import { CalendarEvent, CalendarEventAction, CalendarEventTimesChangedEvent, CalendarModule } from 'angular-calendar';
import { addHours, format, isSameDay, set, startOfHour, subSeconds } from 'date-fns';
import { cloneDeep, union } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-segment-calendar',
    templateUrl: './segment-calendar.component.html',
    imports: [LowerCasePipe, DatePipe, MatTooltipModule, TranslateModule, CalendarModule],
    providers: [provideCalendar()],
})
export class SegmentCalendarComponent implements OnChanges {
    @Input() newSegment: SegmentRangeDialogResponse | null = null;
    @Input() initSegments: SegmentRangeDialogRanges[] = [];

    @Output() eventTimesChanged = new EventEmitter<CalendarEvent<any>[]>();

    private actions: CalendarEventAction[] = [
        {
            label: '<i class="material-icons s-16">edit</i>',
            onClick: ({ event }: { event: CalendarEvent }): void => {
                this.editEvent(event);
            },
            cssClass: 'text-warning-500',
        },
        {
            label: '<i class="material-icons s-16">delete</i>',
            onClick: ({ event }: { event: CalendarEvent }): void => {
                this.deleteEvent(event);
            },
            cssClass: 'text-error-500',
        },
    ];

    public events: CalendarEvent[] = [];
    public refresh: Subject<boolean> = new Subject<boolean>();
    public viewDate: Date = getRelativeDate(1);

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private invianConfirmationService: InvianConfirmationService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['newSegment'] && changes['newSegment'].currentValue) {
            this.addSegments(changes['newSegment'].currentValue);
        }

        if (changes['initSegments'] && changes['initSegments'].currentValue) {
            this.addSegments({ ranges: changes['initSegments'].currentValue, edit: false });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private addSegments(segments: SegmentRangeDialogResponse): void {
        if (!segments.ranges || segments.ranges.length === 0) return;

        const ranges = segments.ranges;
        let currentEvents = cloneDeep(this.events);
        ranges.forEach((range) => {
            if (this.isOccupied(range.start_hour, range.end_hour)) {
                this.invianMessages.error('calendar.not_allowed');
                return;
            }

            const calendarEvent: CalendarEvent = {
                title: this.generateEventName(range.start_hour, range.end_hour),
                start: range.start_hour,
                end: range.end_hour,
                id: this.generateUuid(range.start_hour, range.end_hour),
                draggable: true,
                resizable: {
                    beforeStart: true,
                    afterEnd: true,
                },
                actions: this.actions,
            };

            currentEvents = union(currentEvents, [calendarEvent]);
        });

        this.events = currentEvents;

        this.eventTimesChanged.emit(this.events);
    }

    private deleteEvent(event: CalendarEvent): void {
        this.invianConfirmationService
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    const eventIndex = this.events.findIndex((e) => e.id === event.id);
                    this.events.splice(eventIndex, 1);

                    this.refresh.next(true);
                    this.eventTimesChanged.emit(this.events);
                }
            });
    }

    private editEvent(event: CalendarEvent) {
        this.matDialog
            .open(SegmentRangeDialogComponent, {
                data: event,
                width: '100%',
                maxWidth: '500px',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((response: SegmentRangeDialogResponse) => {
                if (!response || !response.edit) return;

                if (this.isOccupied(response.ranges[0].start_hour, response.ranges[0].end_hour, event.id as string)) {
                    this.invianMessages.error('calendar.not_allowed');
                    return;
                }

                event.start = response.ranges[0].start_hour;
                event.end = response.ranges[0].end_hour;
                event.title = this.generateEventName(event.start, event.end);
                event.id = this.generateUuid(event.start, event.end);

                this.refresh.next(true);
                this.eventTimesChanged.emit(this.events);
            });
    }

    private generateEventName(start: Date, end: Date): string {
        return format(start, 'HH:mm a') + ' - ' + format(end, 'HH:mm a');
    }

    private generateUuid(start: Date, end: Date): string {
        return `${format(start, 'MMddHH')}${format(end, 'MMddHH')}`;
    }

    private isOccupied(start: Date, end: Date, ignoreId?: string): boolean {
        return this.events.some((event) => {
            if (event.id === ignoreId) return false;
            return (
                Dates.isBetweenDates(start, event.start, event.end!, { inclusiveStart: true, inclusiveEnd: true }) ||
                Dates.isBetweenDates(end, event.start, event.end!, { inclusiveStart: true, inclusiveEnd: true }) ||
                Dates.isBetweenDates(event.start, start, end, { inclusiveStart: true, inclusiveEnd: true }) ||
                Dates.isBetweenDates(event.end!, start, end, { inclusiveStart: true, inclusiveEnd: true })
            );
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handles the click event on an hour segment in the calendar
     */
    public onHourSegmentClicked(event: { date: Date; sourceEvent: MouseEvent }) {
        let hourEnd = addHours(event.date, 1);

        // If the end hour is 24, we set it to 23:59:59
        if (hourEnd.getHours() === 0) {
            hourEnd = subSeconds(hourEnd, 1);
        }

        const calendarEvent: CalendarEvent = {
            title: this.generateEventName(event.date, hourEnd),
            start: event.date,
            end: hourEnd,
            draggable: true,
            resizable: {
                beforeStart: true,
                afterEnd: true,
            },
            id: this.generateUuid(event.date, hourEnd),
            actions: this.actions,
        };

        this.events = union(this.events, [calendarEvent]);
        this.eventTimesChanged.emit(this.events);
    }

    /**
     * Handles the event times changed in the calendar
     */
    public onEventTimesChanged(changes: CalendarEventTimesChangedEvent<any>): void {
        const newStart = startOfHour(changes.newStart);
        let newEnd = changes.newEnd;

        if (newEnd!.getMinutes() > 0 || newEnd!.getSeconds() > 0) {
            newEnd = set(newEnd!, { hours: newEnd!.getHours() + 1, minutes: 0, seconds: 0 });
        }

        // If the end hour is 24, we set it to 23:59:59
        if (newEnd!.getHours() === 0) {
            newEnd = subSeconds(newEnd!, 1);
        }

        if (!isSameDay(newStart!, newEnd!)) {
            return;
        }

        if (this.isOccupied(newStart, newEnd!, changes.event.id as string)) {
            this.invianMessages.error('calendar.not_allowed');
            return;
        }

        changes.event.title = this.generateEventName(newStart, newEnd!);
        changes.event.start = newStart;
        changes.event.end = newEnd!;
        changes.event.id = this.generateUuid(newStart, newEnd!);

        this.refresh.next(true);
        this.eventTimesChanged.emit(this.events);
    }

    /**
     * Resets the calendar to its initial state
     */
    public reset(): void {
        this.events = [];
        this.addSegments({ ranges: this.initSegments, edit: false });
        this.refresh.next(true);
    }
}
