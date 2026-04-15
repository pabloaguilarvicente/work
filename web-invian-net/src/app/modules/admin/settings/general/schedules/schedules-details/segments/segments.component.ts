/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { stringToWeekDayAbbr, Weekdays, weekdayToDayweek } from '@invian/components/day-selector/day-select.model';
import { InvianDaySelectorComponent } from '@invian/components/day-selector/day-selector.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SegmentCalendarComponent } from '@modules/admin/settings/general/schedules/schedules-details/segments/segment-calendar/segment-calendar.component';
import {
    SegmentRangeDialogComponent,
    SegmentRangeDialogRanges,
    SegmentRangeDialogResponse,
} from '@modules/admin/settings/general/schedules/schedules-details/segments/segment-range-dialog/segment-range-dialog.component';
import {
    SegmentSingleDialogComponent,
    SegmentSingleDialogData,
} from '@modules/admin/settings/general/schedules/schedules-details/segments/segment-single-dialog/segment-single-dialog.component';
import { getRelativeDate, Schedule, ScheduleSegment } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { CalendarEvent } from 'angular-calendar';
import { set } from 'date-fns';
import { cloneDeep, groupBy, mapValues } from 'lodash-es';
import { take } from 'rxjs';

@Component({
    selector: 'schedules-segments',
    templateUrl: './segments.component.html',
    imports: [
        TranslateModule,
        MatButtonModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        SegmentCalendarComponent,
        InvianDaySelectorComponent,
        MatMenuModule,
        MatIconModule,
        InvianMapToArrayPipe,
    ],
})
export class SegmentsComponent implements OnInit {
    @ViewChild(SegmentCalendarComponent, { static: false }) segmentCalentarComponent!: SegmentCalendarComponent;

    /**
     * Dictionary to convert the day number to the day name
     */
    private daysDictionary: Record<number, string> = {
        0: 'sunday',
        1: 'monday',
        2: 'tuesday',
        3: 'wednesday',
        4: 'thursday',
        5: 'friday',
        6: 'saturday',
    };

    /**
     * Dictionary to convert the day name to the day number
     */
    private daysDictionaryInverse: Record<string, number> = {
        sunday: 0,
        monday: 1,
        tuesday: 2,
        wednesday: 3,
        thursday: 4,
        friday: 5,
        saturday: 6,
    };

    @Input() idSchedule: number | null = null;

    /**
     * Indicates if the component has changes
     */
    public hasChanges = false;

    /**
     * Indicates if the component is loading
     */
    public isLoading = false;
    public newSegment: SegmentRangeDialogResponse | null = null;

    public initSegments: SegmentRangeDialogRanges[] = [];

    public segments: CalendarEvent[] = [];

    public type: 'range' | 'single' = 'range';

    public segmentsSingle = new Map<string, string[]>();

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private schedulesService: SchedulesService,
        private invianMessages: InvianMessagesService,
        private invianConfirmationService: InvianConfirmationService
    ) {}

    ngOnInit(): void {
        this.schedulesService.scheduleSave$.pipe(take(1)).subscribe((schedule: Schedule) => {
            this.type = schedule.type!.toString() as 'range' | 'single';

            this.getSegments();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Fetch the API to get the segments of the schedule. Works on range type.
     */
    private getSegments(): void {
        if (!this.idSchedule) return;
        this.isLoading = true;
        this.schedulesService.getSchedulesSegments(this.idSchedule).subscribe((response) => {
            if (this.type === 'single') {
                this.initSegmentsOnSingleType(response.data);

                this.isLoading = false;
            } else {
                this.initSegmentsOnRangeType(response.data);
            }
        });
    }

    /**
     * T
     * @param scheduleSegments : ScheduleSegment[] - the segments to set
     */
    private initSegmentsOnSingleType(scheduleSegments: ScheduleSegment[]): void {
        const flatted = scheduleSegments.flatMap((segment) =>
            segment.hours.map((hour) => ({
                day: segment.day,
                start: hour.start.substring(0, 5),
            }))
        );

        const grouped = groupBy(flatted, 'start');

        const mappedValues = mapValues(grouped, (value) => value.map((v) => stringToWeekDayAbbr(v.day)!));

        this.segmentsSingle = new Map(Object.entries(mappedValues));
    }

    /**
     * Transform the segments into the ranges to set on the calendar
     * @param scheduleSegments : ScheduleSegment[] - the segments to set
     */
    private initSegmentsOnRangeType(scheduleSegments: ScheduleSegment[]): void {
        const ranges: SegmentRangeDialogRanges[] = [];
        scheduleSegments.forEach((segment: ScheduleSegment) => {
            const date = getRelativeDate(this.daysDictionaryInverse[segment.day]);

            segment.hours.forEach((hour) => {
                if (!hour.start || !hour.end) return;
                ranges.push({
                    start_hour: this.parseHourStringIntoDate(date, hour.start),
                    end_hour: this.parseHourStringIntoDate(date, hour.end),
                });
            });
        });
        this.isLoading = true;
        this.initSegments = ranges;
    }

    /**
     * Parse the to give it the format to send to the API. Works on single type.
     * @returns : ScheduleSegment[] - the body to send to the API
     */
    private generateSingleBody(): ScheduleSegment[] {
        const body: ScheduleSegment[] = [];
        const hoursGrouped = new Map<string, string[]>();

        this.segmentsSingle.forEach((days, hour) => {
            days.forEach((day) => {
                const formattedDay = weekdayToDayweek(day as Weekdays);

                const hours = hoursGrouped.get(formattedDay) || [];
                hours.push(hour);

                hoursGrouped.set(formattedDay, hours);
            });
        });

        for (const value of hoursGrouped.entries()) {
            const hours = value[1].sort();
            body.push({
                day: value[0],
                hours: hours.map((hour: string) => {
                    return {
                        start: hour + ':00',
                        end: hour + ':59',
                    };
                }),
            });
        }

        return body;
    }

    /**
     * Parse the to give it the format to send to the API
     * @returns : ScheduleSegment[] - the body to send to the API
     */
    private generateRangeBody(): ScheduleSegment[] {
        const body: ScheduleSegment[] = [];

        const segmentsParsed = this.segments.map((segment) => {
            return {
                day: this.daysDictionary[segment.start.getDay()],
                start: Dates.format(segment.start, DateFormat.HOUR_01),
                end: Dates.format(segment.end!, DateFormat.HOUR_01),
            };
        });

        const hoursGrouped = groupBy(segmentsParsed, 'day');

        for (const value of Object.entries(hoursGrouped)) {
            body.push({
                day: value[0],
                hours: value[1].map((hour: any) => {
                    return {
                        start: hour.start,
                        end: hour.end,
                    };
                }),
            });
        }

        return body;
    }

    /**
     * Parse a string hour into a date
     * @param date : Date - the date to set the hour
     * @param hour : string - the hour to set in the date. Format: 'HH:mm:ss'
     * @returns : Date - the date with the hour set
     */
    private parseHourStringIntoDate(date: Date, hour: string): Date {
        const [hours, minutes, seconds] = hour.split(':');

        if (!hours || !minutes || !seconds) return date;

        return set(date, {
            hours: Number(hours),
            minutes: Number(minutes),
            seconds: Number(seconds),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public addSegment(): void {
        switch (this.type) {
            case 'single':
                this.matDialog
                    .open(SegmentSingleDialogComponent, {
                        data: null,
                        width: '100%',
                        maxWidth: '500px',
                        autoFocus: false,
                    })
                    .afterClosed()
                    .subscribe((response: SegmentSingleDialogData) => {
                        if (!response) return;

                        this.segmentsSingle.set(response.time, response.days);
                        this.segmentsSingle = cloneDeep(this.segmentsSingle);
                        this.hasChanges = true;
                    });
                break;
            case 'range':
                this.matDialog
                    .open(SegmentRangeDialogComponent, {
                        data: null,
                        width: '100%',
                        maxWidth: '500px',
                        autoFocus: false,
                    })
                    .afterClosed()
                    .subscribe((response: SegmentRangeDialogResponse) => {
                        if (!response || response.edit) return;

                        this.newSegment = response;
                    });
                break;
        }
    }

    /**
     * Cancel the changes
     */
    public onCancel(): void {
        switch (this.type) {
            case 'single':
                if (!this.idSchedule) {
                    this.segmentsSingle.clear();
                } else {
                    this.getSegments();
                }
                break;
            case 'range':
                this.segments = [];
                this.segmentCalentarComponent.reset();
                this.isLoading = true;
                break;
        }

        this.hasChanges = false;
    }

    /**
     * Delete a single schedule
     * @param time : string - the time to delete
     */
    public deleteSingleSchedule(time: string): void {
        this.invianConfirmationService
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response !== 'confirmed') return;

                this.segmentsSingle.delete(time);
                this.segmentsSingle = cloneDeep(this.segmentsSingle);
                this.hasChanges = true;
            });
    }

    /**
     * Open the modal to edit a single segment
     * @param time : string - the time to edit
     */
    public editSingleSegment(time: string): void {
        const days = this.segmentsSingle.get(time);
        if (!days) return;

        this.matDialog
            .open<SegmentSingleDialogComponent, SegmentSingleDialogData>(SegmentSingleDialogComponent, {
                data: {
                    days: days as Weekdays[],
                    time,
                },
                width: '100%',
                maxWidth: '500px',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((response: SegmentSingleDialogData) => {
                if (!response) return;

                if (response.time !== time) {
                    this.segmentsSingle.delete(time);
                }

                this.segmentsSingle.set(response.time, response.days);
                this.segmentsSingle = cloneDeep(this.segmentsSingle);
                this.hasChanges = true;
            });
    }

    /**
     * Handle the event emitted by the calendar.
     * Works on range type.
     * @param event : CalendarEvent[] - the event emitted by the calendar
     */
    public onEventTimesChanged(event: CalendarEvent[]): void {
        setTimeout(() => {
            this.segments = event;
            if (!this.isLoading) this.hasChanges = true;
            this.isLoading = false;
        });
    }

    /**
     * Save the segments
     */
    public saveSegments(): void {
        this.isLoading = true;

        const body = this.type === 'single' ? this.generateSingleBody() : this.generateRangeBody();

        if (this.idSchedule) {
            this.schedulesService.addScheduleSegment(this.idSchedule, body).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.isLoading = false;
                    this.hasChanges = false;
                },
                error: () => {
                    this.isLoading = false;
                },
            });
        } else {
            this.schedulesService.segmentsSave = body;
        }
    }
}
