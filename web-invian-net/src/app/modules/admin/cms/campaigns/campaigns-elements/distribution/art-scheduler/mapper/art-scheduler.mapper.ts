import { getDatesFromWeekdays, stringToWeekDayAbbr, Weekdays } from '@invian/components/day-selector/day-select.model';
import { Dates } from '@invian/pipes/dates/dates.models';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { difference } from 'lodash';

function isInRange(hour: string, range: { start: string; end: string }): boolean {
    const isFullDay = range.end === '23:59:59';
    if (isFullDay) {
        return hour >= range.start;
    }
    return hour >= range.start && hour < range.end;
}

export function mapExcludeDays(scheduleDays: ScheduleDay[]): Weekdays[] {
    const allDays = [Weekdays.MON, Weekdays.TUE, Weekdays.WED, Weekdays.THU, Weekdays.FRI, Weekdays.SAT, Weekdays.SUN];

    const weekdays = scheduleDays.map((segment) => stringToWeekDayAbbr(segment.day) as Weekdays).filter(Boolean);

    return difference(allDays, weekdays);
}

export function mapExcludeDates(start: string | Date, end: string | Date, scheduleDays: ScheduleDay[]): Date[] {
    const startDate = new Date(Dates.startOrEnd('start', start));
    const endDate = new Date(Dates.startOrEnd('end', end));
    const excludeDays = mapExcludeDays(scheduleDays);
    const weekdayDatesMap = getDatesFromWeekdays(startDate, endDate, excludeDays);

    return Object.values(weekdayDatesMap).flat();
}

export function mapExcludedTimes(scheduleDay: Partial<ScheduleDay>): string[] {
    const ranges = scheduleDay.hours!;
    const allHours: string[] = [];

    for (let h = 0; h < 24; h++) {
        allHours.push(h.toString().padStart(2, '0') + ':00:00');
    }

    return allHours.filter((hour) => !ranges.some((range) => isInRange(hour, range)));
}

export function mapFullExcludedTimes(scheduleDays: Partial<ScheduleDay>[]): Record<Weekdays, string[]> {
    const excludedTimesPerDay: Record<Weekdays, string[]> = {
        [Weekdays.SUN]: [],
        [Weekdays.MON]: [],
        [Weekdays.TUE]: [],
        [Weekdays.WED]: [],
        [Weekdays.THU]: [],
        [Weekdays.FRI]: [],
        [Weekdays.SAT]: [],
    };

    scheduleDays.forEach((segment) => {
        if (!segment.day) return;
        const day = stringToWeekDayAbbr(segment.day);
        if (!day) return;
        excludedTimesPerDay[day] = mapExcludedTimes(segment);
    });

    return excludedTimesPerDay;
}
