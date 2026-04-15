/* eslint-disable @typescript-eslint/no-explicit-any */
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Hour, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { CalendarEvent } from 'angular-calendar';
import { max, min, roundToNearestMinutes, subSeconds } from 'date-fns';
import { groupBy } from 'lodash-es';
import { Weekdays, getWeekDayFromDate, weekdayToDayweek } from '../day-selector/day-select.model';
import { ProgrammaticTimeSegmentData } from './programmatic-times.component';

export function computeExcludedTimes(plainExcludeTimes: string[], calendarOptions: any): Hour[] {
    let excludedTimes = Array.from(
        new Set(
            plainExcludeTimes.map((time) => {
                return Number(Dates.roundToNearestHour(time)!.split(':')[0]);
            })
        )
    );
    excludedTimes = excludedTimes
        .sort((a, b) => a - b)
        .filter((hour) => hour >= calendarOptions.dayStartHour && hour <= calendarOptions.dayEndHour);

    if (excludedTimes.length === 0) {
        return [];
    }

    const excludeRanges: Hour[] = [];
    let lastCheckedHour = excludedTimes[0];

    if (excludedTimes.length === 1) {
        excludeRanges.push({
            start: `${String(excludedTimes[0]).padStart(2, '0')}:00:00`,
            end: `${String(excludedTimes[0]).padStart(2, '0')}:59:59`,
        });
    }

    for (let i = 1; i < excludedTimes.length; i++) {
        const currentHour = excludedTimes[i];
        const previousHour = excludedTimes[i - 1];
        if (currentHour !== previousHour + 1) {
            excludeRanges.push({
                start: `${String(lastCheckedHour).padStart(2, '0')}:00:00`,
                end: `${String(previousHour).padStart(2, '0')}:59:59`,
            });
            lastCheckedHour = currentHour;
        }

        if (i === excludedTimes.length - 1) {
            excludeRanges.push({
                start: `${String(lastCheckedHour).padStart(2, '0')}:00:00`,
                end: `${String(currentHour).padStart(2, '0')}:59:59`,
            });
        }
    }

    return excludeRanges;
}

export function parseEndHour(end: Date): Date {
    if (Dates.hasTime(end)) return subSeconds(end, 1);
    if (Dates.hasTime(end, '59:59')) return end;

    const rounded = Dates.roundDateToNearestHour(end);
    return rounded ? subSeconds(new Date(rounded), 1) : end;
}

export function parseHourStringToHourDate(start: Date, end: Date, hourString: Hour[]): DateRange<Date>[] {
    return hourString
        .map(({ start: s, end: e }) => {
            const [h1, m1, sec1] = s.split(':').map(Number);
            const [h2, m2, sec2] = e.split(':').map(Number);
            const segStart = new Date(start);
            segStart.setHours(h1 % 24, m1, sec1, 0);
            const segEnd = new Date(end);
            if (h2 === 24) {
                segEnd.setDate(segEnd.getDate() + 1);
                segEnd.setHours(0, 0, 0, 0);
            } else {
                segEnd.setHours(h2, m2, sec2, 0);
            }

            return { start: segStart, end: segEnd };
        })
        .sort((a, b) => a.start.getTime() - b.start.getTime())
        .filter((seg) => seg.end > start && seg.start < end);
}

export function splitIntoAllowedIntervals(start: Date, end: Date, forbidden: Hour[]): [Date, Date][] {
    const parsed = parseHourStringToHourDate(start, end, forbidden);

    const result: [Date, Date][] = [];
    let cursor = new Date(start);

    for (const seg of parsed) {
        const blockStart = max([seg.start, start]);
        const blockEnd = min([seg.end, end]);

        if (cursor < blockStart) {
            result.push([new Date(cursor), new Date(blockStart)]);
        }

        if (blockEnd > cursor) {
            cursor = new Date(roundToNearestMinutes(blockEnd));
        }

        if (cursor >= end) break;
    }

    if (cursor < end) {
        result.push([new Date(cursor), new Date(end)]);
    }

    return result;
}

export function convertEventsToSegmentData(
    events: CalendarEvent<ProgrammaticTimeSegmentData>[]
): ProgrammaticTimeSegmentData[] {
    const segmentData: ProgrammaticTimeSegmentData[] = [];

    const groupedByMetaId = groupBy(events, 'meta.id');

    Array.from(Object.entries(groupedByMetaId)).forEach(([id, events]) => {
        if (id === 'undefined') return;
        const mapped = events.map((event) => {
            return {
                start: new Date(event.start),
                end: new Date(event.end!),
                day: getWeekDayFromDate(new Date(event.start)),
            };
        });
        const daysGrouped = groupBy(mapped, 'day');

        const scheduleDays: Pick<ScheduleDay, 'day' | 'hours'>[] = [];

        Array.from(Object.entries(daysGrouped)).forEach(([day, events]) => {
            scheduleDays.push({
                day: weekdayToDayweek(day as Weekdays),
                hours: events.map((event) => {
                    return {
                        start: Dates.format(event.start, 'HH:mm:ss'),
                        end: Dates.format(event.end!, 'HH:mm:ss'),
                    };
                }),
            });
        });

        segmentData.push({
            id: Number(id),
            name: events[0].meta!.name!,
            scheduleDays,
        });
    });

    return segmentData;
}

export function isCalendarEvents(data: any): data is CalendarEvent[] {
    return (
        Array.isArray(data) &&
        data.every(
            (event) =>
                typeof event.start === 'string' &&
                typeof event.end === 'string' &&
                typeof event.title === 'string' &&
                typeof event.color === 'object' &&
                typeof event.color.primary === 'string' &&
                typeof event.color.secondary === 'string' &&
                typeof event.color.secondaryText === 'string' &&
                typeof event.meta === 'object' &&
                typeof event.meta.id === 'number' &&
                typeof event.meta.name === 'string' &&
                typeof event.resizable === 'object' &&
                typeof event.resizable.beforeStart === 'boolean' &&
                typeof event.resizable.afterEnd === 'boolean'
        )
    );
}
