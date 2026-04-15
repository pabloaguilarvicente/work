/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    getDatesFromWeekdays,
    stringToWeekDayAbbr,
    Weekdays,
    weekdayToDayweek,
} from '@invian/components/day-selector/day-select.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import {
    flattenDatesAndDays,
    OpportunityArtSchedule,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import {
    computeRemainingDays,
    datesToDays,
    daysToDates,
    mapDaysAndDates,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.helper';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { endOfDay, isBefore, startOfDay } from 'date-fns';
import { isEqual, keyBy, sortBy, sum, uniq, xor } from 'lodash';

export function isScheduleEqual(
    schedule1: Partial<OpportunityArtSchedule>,
    schedule2: Partial<OpportunityArtSchedule>
): boolean {
    const { days: days1, dates: dates1, times: times1 } = schedule1;
    const { days: days2, dates: dates2, times: times2 } = schedule2;

    const compare = (value1?: any[], value2?: any[]) =>
        isEqual(value1 && value1.length > 0 ? value1 : undefined, value2 && value2.length > 0 ? value2 : undefined);

    return compare(days1, days2) && compare(dates1, dates2) && compare(times1, times2);
}

export function getHourDifference(hour1: string, hour2: string): number {
    const [hours1, minutes1] = hour1.split(':').map(Number);
    const [hours2, minutes2] = hour2.split(':').map(Number);

    if (hour1 > hour2) {
        return hours1 - hours2 + (minutes1 === 59 ? 1 : 0);
    }

    return hours2 - hours1 + (minutes2 === 59 ? 1 : 0);
}

export function getHoursPerDateInCustomSchedules(
    schedules: Partial<OpportunityArtSchedule>[],
    dpwd: Record<Weekdays, Date[]>
): Map<string, number> {
    const hoursPerDay: Map<string, number> = new Map<string, number>();

    for (const schedule of schedules) {
        if (!schedule.days) continue;

        if (schedule.days && schedule.days.length > 0) {
            for (const day of schedule.days) {
                const value = dpwd[day as Weekdays];
                if (value.length === 0) continue;

                const differences = schedule.times
                    ? schedule.times.map((time) => getHourDifference(time.end, time.start))
                    : [0];

                value.forEach((date) => {
                    if (isBefore(endOfDay(date), startOfDay(new Date()))) return;
                    const dateStringify = Dates.format(date, DateFormat.DATE_01);
                    if (hoursPerDay.has(dateStringify)) {
                        hoursPerDay.set(dateStringify, hoursPerDay.get(dateStringify)! + sum(differences));
                    } else {
                        hoursPerDay.set(dateStringify, sum(differences));
                    }
                });
            }
            continue;
        }

        if (!schedule.dates || schedule.dates.length === 0) continue;

        for (const date of schedule.dates) {
            const d = new Date(date + DateFormat.START_HOUR);
            if (isBefore(endOfDay(d), startOfDay(new Date()))) continue;
            const differences = schedule.times
                ? schedule.times.map((time) => getHourDifference(time.end, time.start))
                : [0];
            const dateStringify = Dates.format(date, DateFormat.DATE_01);
            if (hoursPerDay.has(dateStringify)) {
                hoursPerDay.set(dateStringify, hoursPerDay.get(dateStringify)! + sum(differences));
            } else {
                hoursPerDay.set(dateStringify, sum(differences));
            }
        }
    }

    return hoursPerDay;
}

/**
 *
 * Removes times per day if its the default times, and send undefined if the whole custom schedule is
 * the same as the default unit schedule.
 *
 * It returns transforming every custom schedule in order to set an array of DayWeek in the days property,
 * or an array of dates formmated with DateFormat.DATE_01 in the dates property. It should be undefined
 * if the type its differente from the property
 *
 * @param scheduleData : OpportunityArtSchedule - Custom schedules
 * @param unitSchedule : ScheduleDay[] - Schedule of the unit
 * @returns Partial<OpportunityArtSchedule>[] | undefined - Undefined in case the custom schedule is the same as the unit schedule.
 *     Otherwise, the custom schedule parsed
 */
export function parseSchedule(
    scheduleData: Partial<OpportunityArtSchedule>[],
    unitSchedule: ScheduleDay[],
    type: 'days' | 'dates',
    range: DateRange<Date>,
    checkTimes = true
): Partial<OpportunityArtSchedule>[] | undefined {
    const scheduleDataWithRemovedEmpties = scheduleData.filter(
        (schedule) => (schedule.dates && schedule.dates?.length > 0) || (schedule.days && schedule.days?.length > 0)
    );
    const scheduleDataParsed: Partial<OpportunityArtSchedule>[] = checkTimes
        ? removeTimesIfDefault(scheduleDataWithRemovedEmpties, unitSchedule).map((schedule) => {
              const newSchedule: Partial<OpportunityArtSchedule> = schedule;

              newSchedule.times = schedule.times && schedule.times.length > 0 ? schedule.times : undefined;
              if (type === 'dates') {
                  return {
                      ...newSchedule,
                      dates:
                          schedule.dates && schedule.dates.length > 0
                              ? schedule.dates
                              : daysToDates(schedule.days as Weekdays[], range),
                      days: undefined,
                  };
              }

              return schedule;
          })
        : scheduleDataWithRemovedEmpties;

    if (scheduleDataParsed.length === 0) return undefined;

    if (scheduleDataParsed.some((schedule) => schedule.times && schedule.times.length > 0)) {
        return scheduleDataParsed.map((schedule) => ({
            ...schedule,
            days:
                schedule.days && schedule.days.length > 0
                    ? schedule.days.map((d) => weekdayToDayweek(d as Weekdays) ?? d)
                    : undefined,
            dates: schedule.dates && schedule.dates.length > 0 ? schedule.dates : undefined,
        }));
    }
    if (!datesOrDaysIsEqualToDefaultSchedule(scheduleDataParsed, unitSchedule, type, range)) {
        return scheduleDataParsed.map((schedule) => ({
            ...schedule,
            days:
                schedule.days && schedule.days.length > 0
                    ? schedule.days.map((d) => weekdayToDayweek(d as Weekdays) ?? d)
                    : undefined,
            dates: schedule.dates && schedule.dates.length > 0 ? schedule.dates : undefined,
        }));
    }

    return undefined;
}

export function datesOrDaysIsEqualToDefaultSchedule(
    scheduleData: Partial<OpportunityArtSchedule>[],
    unitSchedule: ScheduleDay[],
    type: 'days' | 'dates',
    range: DateRange<Date>
) {
    const { days, dates } = flattenDatesAndDays(scheduleData);
    const mapped = mapDaysAndDates(days, dates, range, type);

    if (type === 'dates') {
        const datesInDefaultSchedule = Object.values(
            getDatesFromWeekdays(
                range.start,
                range.end,
                unitSchedule.map((s) => stringToWeekDayAbbr(s.day) ?? s.day) as Weekdays[]
            )
        )
            .flat()
            .map((d) => Dates.format(d, DateFormat.DATE_01));
        if (isEqual(mapped.sort(), datesInDefaultSchedule.sort())) return true;
    }

    if (type === 'days') {
        const daysInDefaultSchedule = unitSchedule.map((s) => stringToWeekDayAbbr(s.day) ?? s.day);
        if (isEqual(mapped.sort(), daysInDefaultSchedule.sort())) return true;
    }

    return false;
}

export function removeTimesIfDefault(
    scheduleData: Partial<OpportunityArtSchedule>[],
    unitSchedule: ScheduleDay[]
): Partial<OpportunityArtSchedule>[] {
    const scheduleDataParsed: Partial<OpportunityArtSchedule>[] = [];
    const unitScheduleGrouped = keyBy(unitSchedule, (s) => s.day);

    let isDefault = true;

    scheduleData.forEach((schedule) => {
        if (!schedule.days && !schedule.dates) {
            return;
        }
        if (!schedule.times) {
            scheduleDataParsed.push(schedule);
            return;
        }
        const formattedTimes = sortBy(
            schedule.times.map((time) => {
                return {
                    start: time.start,
                    end: Dates.roundToNearestHour(time.end) || undefined,
                };
            }),
            'start'
        );

        const days =
            schedule.days && schedule.days.length > 0
                ? schedule.days
                : schedule.dates
                  ? datesToDays(schedule.dates)
                  : [];

        if (days.length === 0) return;

        const { daysWithDefaultTimes, daysWithCustomTimes } = computeRemainingDays(
            days,
            unitScheduleGrouped,
            formattedTimes
        );

        if (daysWithCustomTimes.length > 0) {
            const remainingSchedule = {
                ...schedule,
                id: schedule.id,
                days: daysWithCustomTimes,
                times: schedule.times,
            };
            scheduleDataParsed.push(remainingSchedule);
            isDefault = false;
        }
        if (daysWithDefaultTimes.length > 0) {
            const remainingSchedule = {
                ...schedule,
                id: schedule.id,
                days: daysWithDefaultTimes,
                times: [],
            };
            scheduleDataParsed.push(remainingSchedule);
        }
    });

    // If the schedule is default, return an empty array, this will be interpreted as a
    // delete operation of every custom schedule
    const totalDays = uniq(scheduleDataParsed.flatMap((s) => s.days))
        .filter((d) => d !== undefined)
        .map((d) => weekdayToDayweek(d as Weekdays));

    if (isDefault && xor(totalDays, Object.keys(unitScheduleGrouped)).length === 0) {
        return [];
    }

    return scheduleDataParsed;
}
