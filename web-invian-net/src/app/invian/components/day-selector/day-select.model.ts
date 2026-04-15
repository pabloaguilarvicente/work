/**
 * @file day-select.model.ts
 * @description
 * Set of functions to work with weekdays
 * Note: For purposes of this project, the use of the word weekday is used to referred to every day of the week.
 * Not only monday to friday as the word means.
 */
import { Language, Languages } from '@core/translate/translate.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { DaysWeek } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import {
    addDays,
    differenceInDays,
    eachDayOfInterval,
    getDay,
    isAfter,
    isValid,
    setHours,
    setMinutes,
    setSeconds,
    startOfDay,
    startOfWeek,
} from 'date-fns';

/**
 * Represents the short versin of weekdays.
 * Used to show them in the UI via i18n
 */
export enum Weekdays {
    SUN = 'su',
    MON = 'mo',
    TUE = 'tu',
    WED = 'we',
    THU = 'th',
    FRI = 'fr',
    SAT = 'sa',
}

/**
 * Map of short version of weekdays to full version
 */
export const weekdayAbbr = new Map<string, string>([
    [Weekdays.SUN, 'time_system.weekdays.sunday'],
    [Weekdays.MON, 'time_system.weekdays.monday'],
    [Weekdays.TUE, 'time_system.weekdays.tuesday'],
    [Weekdays.WED, 'time_system.weekdays.wednesday'],
    [Weekdays.THU, 'time_system.weekdays.thursday'],
    [Weekdays.FRI, 'time_system.weekdays.friday'],
    [Weekdays.SAT, 'time_system.weekdays.saturday'],
]);

/**
 * Get the translation key of the weekday using the weekday abbr
 * @param day : Weekdays - Weekday key
 * @returns
 * The translation key of the weekday
 */
export const weekdayToTranslation = (day: Weekdays): string => weekdayAbbr.get(day) || '';

export const weekdayToDayweek = (day: Weekdays): DaysWeek => {
    const translation = weekdayToTranslation(day);
    if (translation.length === 0) {
        throw new Error(`The day ${day} does not have a translation`, {
            cause: day,
        });
    }
    const dayWeek = translation.split('.')[2];

    return dayWeek as DaysWeek;
};

export const dateToDayweek = (date: Date): DaysWeek => {
    const day = getWeekDayFromDate(date);
    return weekdayToDayweek(day);
};

/**
 * Get the short version of the weekday
 * @param day : string - Long weekday name. E.g: 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
 * @returns
 * The short version of the weekday
 */
export const stringToWeekDayAbbr = (day: string): Weekdays | null => {
    const checkingDay = day.toLowerCase();
    for (const [key, value] of weekdayAbbr) {
        if (value === day || value === `time_system.weekdays.${checkingDay}`) {
            return key as Weekdays;
        }
    }
    return null;
};

export const getWeekdaysInRange = (startDate: Date | string, endDate: Date | string): Weekdays[] => {
    let start: Date = Dates.toDate(startDate) as Date;
    let end: Date = Dates.toDate(endDate) as Date;

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('DaySelect: Invalid dates');
    }

    if (isAfter(start, end)) {
        const aux = start;
        start = end;
        end = aux;
    }

    if (differenceInDays(end, start) >= 6) {
        return getWeekDays();
    }

    const weekdays: Weekdays[] = [];
    let current = new Date(start);

    while (current <= end) {
        const dayOfWeek = getWeekDayFromDate(current);

        weekdays.push(dayOfWeek);
        current = addDays(current, 1);
    }

    return weekdays;
};
/**
 * Returns and array of every Date between start and end that belong to the given weekday
 * @param weekday : Weekdays - Weekday key
 * @param start : Date - Start date
 * @param end : Date - End date
 * @returns
 * The dates of the weekday
 */
export const getDatesFromWeekDay = (weekday: Weekdays, start: Date, end: Date): Date[] => {
    const weekdayIndex = getWeekdayIndex(weekday);
    return eachDayOfInterval({ start, end }).filter((date) => getDay(date) === weekdayIndex);
};

/**
 * Returns and array of every Date between start and end that belong to the given weekdays
 * @param weekdays : Weekdays[] - Array of weekdays
 * @param start : Date - Start date
 * @param end : Date - End date
 * @returns
 *  An object with the weekdays as keys and the dates as values
 */
export const getDatesFromWeekdays = (start: Date, end: Date, onlyIncludes?: Weekdays[]): Record<Weekdays, Date[]> => {
    const eachDate = eachDayOfInterval({ start, end });

    return groupDatesPerWeekday(eachDate, onlyIncludes);
};

export const groupDatesPerWeekday = (dates: Date[], onlyIncludes?: Weekdays[]): Record<Weekdays, Date[]> => {
    if (!onlyIncludes) {
        onlyIncludes = getWeekDays();
    }
    const dd: Record<Weekdays, Date[]> = {
        [Weekdays.SUN]: [],
        [Weekdays.MON]: [],
        [Weekdays.TUE]: [],
        [Weekdays.WED]: [],
        [Weekdays.THU]: [],
        [Weekdays.FRI]: [],
        [Weekdays.SAT]: [],
    };

    dates.forEach((date) => {
        const dayName: Weekdays = getWeekDayFromDate(date);
        if (onlyIncludes.includes(dayName)) {
            dd[dayName] = [...dd[dayName], date];
        }
    });

    return dd;
};

/**
 * Gets an array of weekdays sorted based on the current language
 * @returns
 * The array of weekdays
 */
export const getWeekDays = (): Weekdays[] => {
    const lang = Languages.getLanguage();

    switch (lang) {
        case Language.ES:
            return [Weekdays.MON, Weekdays.TUE, Weekdays.WED, Weekdays.THU, Weekdays.FRI, Weekdays.SAT, Weekdays.SUN];
        case Language.PT:
            return [Weekdays.MON, Weekdays.TUE, Weekdays.WED, Weekdays.THU, Weekdays.FRI, Weekdays.SAT, Weekdays.SUN];
        case Language.EN:
            return [Weekdays.SUN, Weekdays.MON, Weekdays.TUE, Weekdays.WED, Weekdays.THU, Weekdays.FRI, Weekdays.SAT];
        default:
            return [Weekdays.SUN, Weekdays.MON, Weekdays.TUE, Weekdays.WED, Weekdays.THU, Weekdays.FRI, Weekdays.SAT];
    }
};

/**
 * Calculates how many dates there are between start and end for each weekday
 * @param start : Date - Start date
 * @param end : Date - End date
 * @returns
 *  An object with the weekdays as keys and the number of dates as values
 */
export const getDatesLengthPerWeekDay = (start: Date, end: Date): Record<Weekdays, number> => {
    const dd: Record<Weekdays, number> = {
        [Weekdays.SUN]: 0,
        [Weekdays.MON]: 0,
        [Weekdays.TUE]: 0,
        [Weekdays.WED]: 0,
        [Weekdays.THU]: 0,
        [Weekdays.FRI]: 0,
        [Weekdays.SAT]: 0,
    };

    const totalDays = differenceInDays(end, start) + 1;
    const startDay = getDay(start);

    const fullWeeks = Math.floor(totalDays / 7);
    const remainingDays = totalDays % 7;

    Object.keys(dd).forEach((day) => {
        dd[day as Weekdays] = fullWeeks;
    });

    for (let i = 0; i < remainingDays; i++) {
        const dayIndex = (startDay + i) % 7;
        const dayName = Object.keys(dd)[dayIndex];
        dd[dayName as Weekdays]++;
    }
    return dd;
};

/**
 * Get the date from the current week that belong to the given weekday and set the given hour
 * @param weekday : Weekdays - Weekday key
 * @param hour : string - Hour in format 'HH:mm:ss'
 * @returns
 *  The date of the weekday
 */
export const getDateFromWeek = (
    weekday: string | Weekdays,
    hour: string,
    weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0
): Date | null => {
    const [hours, minutes, seconds] = hour.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) {
        return null;
    }
    const weekStart = startOfWeek(startOfDay(new Date()), {
        weekStartsOn: weekStartsOn,
    });

    let dayIndex = getWeekdayIndex(stringToWeekDayAbbr(weekday) || (weekday as Weekdays)) - weekStartsOn;

    if (dayIndex < 0) {
        dayIndex += 7;
    }

    const baseDate = addDays(weekStart, dayIndex);

    let result = setHours(baseDate, hours);
    result = setMinutes(result, minutes);
    result = setSeconds(result, seconds);

    return isValid(result) ? result : null;
};

/**
 * Check the array of dates to get the number of dates per weekday
 * @param dates : Date[] - Array of dates
 * @returns An object with the weekdays as keys and the number of dates as values
 */
export const getDatesLengthPerWeekdayInDateList = (dates: Date[]): Record<Weekdays, number> => {
    const dd: Record<Weekdays, number> = {
        [Weekdays.SUN]: 0,
        [Weekdays.MON]: 0,
        [Weekdays.TUE]: 0,
        [Weekdays.WED]: 0,
        [Weekdays.THU]: 0,
        [Weekdays.FRI]: 0,
        [Weekdays.SAT]: 0,
    };

    dates.forEach((date) => {
        const dayIndex = getDay(date);
        const dayName = Object.keys(dd)[dayIndex];
        dd[dayName as Weekdays]++;
    });
    return dd;
};

/**
 * Always return the same day of the week without considering the language
 * @param date : Date - Date to get the weekday
 * @returns : Weekdays - Weekday of the date
 */
export const getWeekDayFromDate = (date: Date): Weekdays => {
    switch (getDay(date)) {
        case 0:
            return Weekdays.SUN;
        case 1:
            return Weekdays.MON;
        case 2:
            return Weekdays.TUE;
        case 3:
            return Weekdays.WED;
        case 4:
            return Weekdays.THU;
        case 5:
            return Weekdays.FRI;
        case 6:
            return Weekdays.SAT;
        default:
            return Weekdays.SUN;
    }
};

/**
 *  Always return the same day of the week without considering the language
 * @param day : Weekdays - Day to get the index
 * @returns
 */
export const getWeekdayIndex = (day: Weekdays): 1 | 2 | 3 | 4 | 5 | 6 | 0 => {
    switch (day) {
        case Weekdays.SUN:
            return 0;
        case Weekdays.MON:
            return 1;
        case Weekdays.TUE:
            return 2;
        case Weekdays.WED:
            return 3;
        case Weekdays.THU:
            return 4;
        case Weekdays.FRI:
            return 5;
        case Weekdays.SAT:
            return 6;
        default:
            return 0;
    }
};

export const getOutOfRangeDays = (weekdays: Weekdays[], range: DateRange<string>): Weekdays[] => {
    const daysDifference = differenceInDays(new Date(range.end), new Date(range.start));

    // 6 days of difference means that the range last 1 week or more
    if (daysDifference >= 6) return [];

    const firstWeekday = new Date(range.start + DateFormat.START_HOUR).getDay();

    return weekdays.filter((day) => {
        const weekdayIndex = getWeekdayIndex(day);
        const fixedIndex = weekdayIndex < firstWeekday ? weekdayIndex + 7 : weekdayIndex;
        return fixedIndex < firstWeekday || fixedIndex > firstWeekday + daysDifference;
    });
};
