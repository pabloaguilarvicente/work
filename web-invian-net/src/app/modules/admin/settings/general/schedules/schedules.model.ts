import { addDays, startOfDay, startOfWeek } from 'date-fns';

export interface Schedule {
    id: number;
    name: string;
    description: string | null;
    type: ScheduleType;
    week_init_day: string;
    enabled: boolean;
    visible: boolean;
}

export interface ScheduleDay {
    id: number;
    day: string;
    enabled: boolean;
    visible: boolean;
    hours: Hour[];
    schedule: Pick<Schedule, 'id' | 'name' | 'description' | 'enabled' | 'visible' | 'week_init_day'>;
}

export interface ScheduleSegment {
    day: string;
    hours: Hour[];
    enabled?: boolean;
    visible?: boolean;
}

export interface Hour {
    start: string;
    end: string;
}

export enum ScheduleType {
    'range',
    'single',
}

export const daysList = [
    {
        name: 'Monday',
        value: getRelativeDate(1),
    },
    {
        name: 'Tuesday',
        value: getRelativeDate(2),
    },
    {
        name: 'Wednesday',
        value: getRelativeDate(3),
    },
    {
        name: 'Thursday',
        value: getRelativeDate(4),
    },
    {
        name: 'Friday',
        value: getRelativeDate(5),
    },
    {
        name: 'Saturday',
        value: getRelativeDate(6),
    },
    {
        name: 'Sunday',
        value: getRelativeDate(0),
    },
];

/**
 * Get the date of the day of the week
 *
 * @param dayOfWeek : number - 1 to 7 (1: Monday, 2: Tuesday, 3: Wednesday, 4: Thursday, 5: Friday, 6: Saturday, 7: Sunday)
 * @returns : Date - the date of the day of the week
 */

export function getRelativeDate(dayOfWeek: number): Date {
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 0 }); // 0 represents Sunday
    const desiredDay = addDays(weekStart, dayOfWeek); // add the number of days to the beginning of the week
    return startOfDay(desiredDay);
}
