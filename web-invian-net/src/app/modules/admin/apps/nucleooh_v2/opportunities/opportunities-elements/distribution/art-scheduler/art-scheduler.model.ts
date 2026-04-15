import {
    dateToDayweek,
    getDatesFromWeekdays,
    getWeekDayFromDate,
    groupDatesPerWeekday,
    stringToWeekDayAbbr,
    Weekdays,
    weekdayToDayweek,
} from '@invian/components/day-selector/day-select.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { OpportunityFaceArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { eachDayOfInterval } from 'date-fns';
import { difference, uniq } from 'lodash-es';

export type DaysWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface OpportunityArtSchedulerPayload {
    opportunities_faces_arts_id?: number;
    days?: DaysWeek[];
    times?: DateRange<string>[];
    dates?: string[];
}
export interface OpportunityArtSchedule {
    id: number;
    days: string[];
    dates: string[];
    times: DateRange<string>[];
    face_art: OpportunityFaceArtDates;
    created_at: string;
    updated_at: string;
}
export interface UnitExclution {
    days?: Weekdays[];
    dates?: Dates[];
    times?: Record<Weekdays, string[]>;
}

export function flattenDatesAndDays(customSchedule: Partial<OpportunityArtSchedule>[]): {
    days: string[];
    dates: string[];
} {
    const days: string[] = Array.from(
        new Set(
            customSchedule
                .map((s) => s.days)
                .filter((d) => d !== undefined)
                .flat()
        )
    ) as string[];
    const dates: string[] = Array.from(
        new Set(
            customSchedule
                .map((s) => s.dates)
                .filter((d) => d !== undefined)
                .flat()
        )
    ) as string[];

    return { days, dates };
}

export function concatDatesByWeekday(dates: string[], grouped: Record<Weekdays, Date[]>): string[] {
    const newDates = dates.map((d) => new Date(d + DateFormat.START_HOUR));
    const concatened = newDates
        .map((d) => {
            const abbr = getWeekDayFromDate(d);
            if (!abbr) return null;
            return grouped[abbr];
        })
        .filter((d) => d)
        .flat()
        .map((d) => {
            return Dates.format(d, DateFormat.DATE_01);
        });
    return uniq(concatened);
}

export function getDatesFromDates(days: DaysWeek[], map: Record<Weekdays, Date[]>): string[] {
    return days
        .map((d) => {
            const abbr = stringToWeekDayAbbr(d);
            if (!abbr || !map[abbr]) return null;
            return map[abbr];
        })
        .filter((d) => d)
        .flat()
        .map((d) => Dates.format(d, DateFormat.DATE_01));
}

export function removeDatesFromSchedule(
    dates: string[],
    range: DateRange<Date>,
    schedules?: Partial<OpportunityArtSchedule>[]
): Partial<OpportunityArtSchedule>[] | undefined {
    if (dates.length === 0) {
        return schedules;
    }

    if (!schedules || schedules.length === 0) {
        return [
            {
                dates: difference(
                    eachDayOfInterval(range).map((d) => Dates.format(d, DateFormat.DATE_01)),
                    dates
                ),
            },
        ];
    }

    return schedules
        .map((schedule) => {
            if ((!schedule.dates && !schedule.days) || dates.length === 0) {
                return undefined;
            }

            if (schedule.dates && schedule.dates.length) {
                const newDates = schedule.dates.filter((d) => !dates.includes(d));
                if (newDates.length === 0) {
                    return undefined;
                }
                return {
                    ...schedule,
                    dates: newDates,
                };
            }

            if (schedule.days && schedule.days.length) {
                const grouped = groupDatesPerWeekday(dates.map((d) => new Date(d + DateFormat.START_HOUR)));
                const includedDays = (Object.keys(grouped) as Weekdays[]).filter((d: Weekdays) => {
                    return grouped[d].length > 0;
                });
                const newDays = schedule.days.filter((d) => !includedDays.includes(stringToWeekDayAbbr(d)!));
                if (newDays.length === 0) {
                    return undefined;
                }
                return {
                    ...schedule,
                    days: newDays,
                };
            }
            return undefined;
        })
        .filter((s) => s !== undefined) as Partial<OpportunityArtSchedule>[] | undefined;
}

export function scheduleAdapter(
    values: {
        days?: string[];
        dates?: string[];
    },
    options?: DateRange<Date>
): {
    dates: string[];
    days: string[];
} {
    if (values.days && values.days.length > 0 && options?.start && options?.end) {
        const dates = getDatesFromWeekdays(
            options.start,
            options.end,
            values.days.map((d) => {
                return stringToWeekDayAbbr(d)!;
            })
        );
        return {
            days: values.days,
            dates: Object.values(dates)
                .flat()
                .map((date) => Dates.format(date, DateFormat.DATE_01)),
        };
    }
    if (values.dates && values.dates.length > 0) {
        const days = uniq(
            values.dates
                .map((d) => {
                    return getWeekDayFromDate(new Date(d + DateFormat.START_HOUR));
                })
                .filter((d) => d !== undefined)
                .map((d) => weekdayToDayweek(d as Weekdays))
        );

        return { dates: values.dates, days: days };
    }
    return { dates: [], days: [] };
}

export function scheduleHasDate(date: string, schedule?: OpportunityArtSchedulerPayload): boolean {
    if (!schedule) {
        return true;
    }

    if (schedule.dates && schedule.dates.length) {
        return schedule.dates.includes(date);
    }

    if (schedule.days && schedule.days.length) {
        try {
            const dayWeek = dateToDayweek(new Date(date + DateFormat.START_HOUR));
            return schedule.days.includes(dayWeek);
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return false;
        }
    }

    return false;
}
