/* eslint-disable @typescript-eslint/no-explicit-any */
import { FaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import {
    getDatesFromWeekdays,
    groupDatesPerWeekday,
    stringToWeekDayAbbr,
    Weekdays,
    weekdayToDayweek,
} from '@invian/components/day-selector/day-select.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { OpportunityArtSchedule } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { OpportunityCustomReproductionPayload } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions.model';
import {
    ArtSchedule,
    ArtSchedulerPayload,
    DaysWeek,
    flattenDatesAndDays,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { CustomReproductionPayload } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions.model';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { getArtDurations } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import { ArtSetup } from '@modules/admin/cms/campaigns/campaigns.models';
import { Hour, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { mergeMaps } from '@shared/functions/map-process';
import { isFalsyOrEmpty } from '@shared/functions/validation-utils';
import { endOfDay, isBefore, startOfDay } from 'date-fns';
import { Dictionary, difference, isEqual, keyBy, partition, sortBy, sum, uniq, xor } from 'lodash';

export function isScheduleEqual(schedule1: Partial<ArtSchedule>, schedule2: Partial<ArtSchedule>): boolean {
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
    schedules: Partial<ArtSchedule>[],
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

export function getHoursPerDateInSchedules(
    schedules: ScheduleDay[],
    dpwd: Record<Weekdays, Date[]>
): Map<string, number> {
    const hoursPerDay: Map<string, number> = new Map<string, number>();

    Object.entries(dpwd).forEach(([key, value]) => {
        if (value.length === 0) return;
        const dayweekString = weekdayToDayweek(key as Weekdays);
        const scheduleDay = schedules.find((day) => day.day === dayweekString);

        if (!scheduleDay) return;
        const differences = scheduleDay.hours.map((time) => getHourDifference(time.end, time.start));

        value.forEach((date) => {
            if (isBefore(endOfDay(date), startOfDay(new Date()))) return;
            const dateStringify = Dates.format(date, DateFormat.DATE_01);
            if (hoursPerDay.has(dateStringify)) {
                hoursPerDay.set(dateStringify, hoursPerDay.get(dateStringify)! + sum(differences));
            } else {
                hoursPerDay.set(dateStringify, sum(differences));
            }
        });
    });

    return hoursPerDay;
}

/**
 * Calculates the required reproductions based on original and current values.
 * If current value is zero, defaults to faceArt's sale_value.
 */
function calculateRequiredReproductions(originalValue: number, currentValue: number, reps: number): number {
    return Math.trunc((reps * currentValue) / originalValue);
}

/**
 * Checks whether the required reproductions fit within the available seconds.
 */
function hasEnoughAvailability(requiredReproductions: number, duration: number, availableSeconds: number): boolean {
    return requiredReproductions * duration <= availableSeconds;
}

/**
 * Creates a CustomReproduccionPayload entry.
 */
function createPayloadEntry(
    faceArtId: number,
    date: string,
    saleValue: number,
    key: 'campaigns' | 'opportunities'
): CustomReproductionPayload | OpportunityCustomReproductionPayload {
    if (key === 'campaigns') {
        return {
            campaigns_faces_arts_id: faceArtId,
            date_at: date,
            sale_value: saleValue,
        };
    }

    return {
        opportunities_faces_arts_id: faceArtId,
        date_at: date,
        sale_value: saleValue,
    };
}

/**
 * Create custom reproductions for each date based on the changes of the times in the custom schedule.
 * The amount of reproductions (sale value) is distributed equivalently between every hour of every date, because of
 * that, the amount of reproductions should be reduce if the times in the custom schedule are reduced in a certain date.
 * If a date has an custom reproductions, it will be updated
 * @param original : Map<string, number> - Amount of hours per date on the schedule of the unit of the face
 * @param current : Map<string, number> - Amount of hours per date on the custom schedule of the face
 * @param faceArt : SDFaceArtDates - Face art data
 * @param availability : FaceAvailability[] - Face availability
 * @param customReps : Map<string, number> - Custom reproductions per date
 * @returns CustomReproduccionPayload[] : Custom reproductions to set for each date
 */
export function getAdjustedSaleValues<T = CustomReproductionPayload | OpportunityCustomReproductionPayload>(
    original: Map<string, number>,
    current: Map<string, number>,
    faceArt: SDFaceArtDates,
    availability: FaceAvailability[],
    strategy: 'campaigns' | 'opportunities',
    currentTotalSaleValue?: number
): T[] {
    const mapDiffs = mergeMaps(original, current);

    const payload: T[] = [];

    mapDiffs.forEach(([originalValue, currentValue], key) => {
        // If its null, undefined or 0
        if (!currentValue || !originalValue) {
            // This payload will be interpretated as a delete operation
            payload.push(createPayloadEntry(faceArt.id, key, 0, strategy) as T);
            return;
        }

        const reps = currentTotalSaleValue || faceArt.sale_value;
        const requiredReproductions = calculateRequiredReproductions(originalValue, currentValue, reps);

        const duration = getArtDurations([faceArt], { artKey: 'art', inverse: false })[0];

        const availableSeconds = (availability.find((a) => a.date === key)?.available_seconds || 0) + duration * reps;

        if (!hasEnoughAvailability(requiredReproductions, duration, availableSeconds)) {
            const maxReps = Math.trunc(availableSeconds / duration);
            payload.push(createPayloadEntry(faceArt.id, key, maxReps, strategy) as T);
            return;
        }

        payload.push(createPayloadEntry(faceArt.id, key, requiredReproductions, strategy) as T);
    });

    return payload;
}

export function detectChanges<T extends DaysWeek | string>(
    prevSet: T[],
    currentSet: T[]
): { added: T[]; removed: T[] } {
    return {
        added: difference(currentSet, prevSet) as T[],
        removed: difference(prevSet, currentSet) as T[],
    };
}

export function hasChangesBasedOnType(
    type: ArtSetup,
    original: Partial<ArtSchedule> | Partial<OpportunityArtSchedule>,
    current: ArtSchedulerPayload
): boolean {
    if (type === ArtSetup.DATES) {
        return hasChanges(original.dates, current.dates) || hasChanges(original.times, current.times);
    }
    return hasChanges(original.days, current.days) || hasChanges(original.times, current.times);
}

export function hasChanges(original: any, current: any): boolean {
    if (isEqual(original, current)) {
        return false;
    }

    if (isFalsyOrEmpty(original) && isFalsyOrEmpty(current)) {
        return false;
    }

    return true;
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
 * @param scheduleData : ArtSchedule - Custom schedules
 * @param unitSchedule : ScheduleDay[] - Schedule of the unit
 * @returns Partial<ArtSchedule>[] | undefined - Undefined in case the custom schedule is the same as the unit schedule.
 *     Otherwise, the custom schedule parsed
 */
export function parseSchedule(
    scheduleData: Partial<ArtSchedule>[],
    unitSchedule: ScheduleDay[],
    type: 'days' | 'dates',
    range: DateRange<Date>,
    checkTimes = true
): Partial<ArtSchedule>[] | undefined {
    const scheduleDataWithRemovedEmpties = scheduleData.filter(
        (schedule) => (schedule.dates && schedule.dates?.length > 0) || (schedule.days && schedule.days?.length > 0)
    );
    const scheduleDataParsed: Partial<ArtSchedule>[] = checkTimes
        ? removeTimesIfDefault(scheduleDataWithRemovedEmpties, unitSchedule).map((schedule) => {
              const newSchedule: Partial<ArtSchedule> = schedule;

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
    scheduleData: Partial<ArtSchedule>[],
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
    scheduleData: Partial<ArtSchedule>[],
    unitSchedule: ScheduleDay[]
): Partial<ArtSchedule>[] {
    const scheduleDataParsed: Partial<ArtSchedule>[] = [];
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

export function computeRemainingDays(
    days: string[],
    unitScheduleGrouped: Dictionary<ScheduleDay>,
    formattedTimes: Partial<Hour>[]
): {
    daysWithDefaultTimes: string[];
    daysWithCustomTimes: string[];
} {
    const [daysWithCustomTimes, daysWithDefaultTimes] = partition(days, (day) => {
        const dayWeek = weekdayToDayweek(day as Weekdays);
        const daySchedule = unitScheduleGrouped[dayWeek];
        const formmatedDayHours = daySchedule.hours.map((hour) => {
            return {
                start: hour.start,
                end: Dates.roundToNearestHour(hour.end),
            };
        });
        const areEqual = isEqual(formmatedDayHours, formattedTimes);
        return !areEqual;
    });

    return {
        daysWithDefaultTimes,
        daysWithCustomTimes,
    };
}

export function mapDaysAndDates(
    days: string[],
    dates: string[],
    range: DateRange<Date>,
    type: 'dates' | 'days'
): string[] | Weekdays[] {
    const weekdays = days.map((d) => {
        return stringToWeekDayAbbr(d) ?? (d as Weekdays);
    });
    if (type === 'dates') {
        if (dates.length > 0) {
            return dates as string[];
        }

        if (days.length > 0) {
            return daysToDates(weekdays, range) as string[];
        }
    }

    if (type === 'days') {
        if (days.length > 0) {
            return days.map((d) => stringToWeekDayAbbr(d) ?? d) as Weekdays[];
        }

        if (dates.length > 0) {
            return datesToDays(dates) as Weekdays[];
        }
    }

    return [];
}

export function datesToDays(dates: string[]): Weekdays[] {
    const grouped = groupDatesPerWeekday(dates.map((d) => new Date(d + DateFormat.START_HOUR)));
    const result: Weekdays[] = [];
    for (const day in grouped) {
        if (grouped[day as Weekdays].length === 0) {
            continue;
        }
        result.push(day as Weekdays);
    }

    return result;
}

export function daysToDates(days: Weekdays[], range: DateRange<Date>): string[] {
    const grouped = getDatesFromWeekdays(range.start, range.end, days);
    return Object.values(grouped)
        .flat()
        .map((d) => Dates.format(d, DateFormat.DATE_01));
}
