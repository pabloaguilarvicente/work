import {
    dateToDayweek,
    getDatesFromWeekdays,
    groupDatesPerWeekday,
    stringToWeekDayAbbr,
    Weekdays,
} from '@invian/components/day-selector/day-select.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { eachDayOfInterval, isAfter, isBefore, isSameDay } from 'date-fns';
import { difference, uniq } from 'lodash';

export type DaysWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface ArtSchedulerPayload {
    campaigns_faces_arts_id?: number;
    days?: DaysWeek[];
    times?: DateRange<string>[];
    dates?: string[];
}
export interface ArtSchedule {
    id: number;
    days: string[];
    dates: string[];
    times: DateRange<string>[];
    face_art: CampaignFaceArtDates;
    created_at: string;
    updated_at: string;
}
export interface UnitExclution {
    days?: Weekdays[];
    dates?: Dates[];
    times?: Record<Weekdays, string[]>;
}

export function flattenDatesAndDays(customSchedule: Partial<ArtSchedule>[]): {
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

export function removeDatesFromSchedule(
    dates: string[],
    range: DateRange<Date>,
    schedules?: Partial<ArtSchedule>[]
): Partial<ArtSchedule>[] | undefined {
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
        .filter((s) => s !== undefined) as Partial<ArtSchedule>[] | undefined;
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
            values.dates.map((d) => {
                return dateToDayweek(new Date(d + DateFormat.START_HOUR));
            })
        );

        return { dates: values.dates, days: days };
    }
    return { dates: [], days: [] };
}

export function scheduleHasDate(date: string, schedule?: Partial<ArtSchedule>[]): boolean {
    if (!schedule) {
        return true;
    }

    const { dates, days } = flattenDatesAndDays(schedule);
    if (dates && dates.length) {
        return dates.includes(date);
    }

    if (days && days.length) {
        try {
            const dayWeek = dateToDayweek(new Date(date + DateFormat.START_HOUR));
            return days.includes(dayWeek);
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return false;
        }
    }

    return false;
}

export function eachDayInInterval(range: DateRange<Date>): Date[] {
    if (isSameDay(range.start, range.end)) {
        return [range.start];
    }
    if (isBefore(range.end, range.start) || isAfter(range.start, range.end)) return [];
    return eachDayOfInterval(range);
}
