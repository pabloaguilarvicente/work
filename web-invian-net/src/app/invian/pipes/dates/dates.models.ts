import { getLocaleLanguage } from '@core/translate/translate.model';
import { capitalize } from '@invian/pipes/capitalize/capitalize.models';
import { Hour } from '@modules/admin/settings/general/schedules/schedules.model';
import { format as formatFns, isAfter, isValid, Locale, parse } from 'date-fns';
import { isNil } from 'lodash-es';

export type DateType = 'date' | 'hour' | 'datetime';

export declare class DateRange<D> {
    /* The start date of the range. */
    start: D;
    /* The end date of the range. */
    end: D;

    /**
     * Ensures that objects with a `start` and `end` property can't be assigned to a variable that
     * expects a `DateRange`
     */
    constructor(
        /* The start date of the range. */
        start: D,
        /* The end date of the range. */
        end: D
    );
}

export class Dates {
    static format(value: Date | string | null | undefined, format: keyof typeof DateFormat | string): string {
        if (isNil(value)) return '';

        if (typeof value === 'string') {
            switch (Dates.getDateType(value)) {
                case 'date':
                    value = new Date(value + DateFormat.START_HOUR);
                    break;
                case 'datetime':
                    value = new Date(value);
                    break;
                default:
                    return '';
            }
        }

        if (!isValid(value)) return '';

        const locale: Locale = getLocaleLanguage();

        if (format in DateFormat) {
            return capitalize(formatFns(value, DateFormat[format as keyof typeof DateFormat], { locale: locale }));
        }

        return capitalize(formatFns(value, format, { locale: locale }));
    }

    static formatHour(hour: number, startOrEnd: 'start' | 'end'): string {
        if (startOrEnd === 'start') {
            if (hour < 10) {
                return `0${hour}:00`;
            } else {
                return `${hour}:00`;
            }
        }

        if (hour < 10) {
            return `0${hour}:59`;
        } else {
            return `${hour}:59`;
        }
    }

    static getLimitHours(hours: Hour[]): Hour {
        const start = Math.min(...hours.map((h) => Number(Dates.roundToNearestHour(h.start)!.split(':')[0])));
        const endHour = Math.max(...hours.map((h) => Number(Dates.roundToNearestHour(h.end)!.split(':')[0])));

        return {
            start: `${String(start).padStart(2, '0')}:00:00`,
            end: `${String(endHour).padStart(2, '0')}:00:00`,
        };
    }

    static roundDateToNearestHour(date: Date | string): string | null {
        if (typeof date === 'string') {
            if (this.hasTime(date)) return date;
            switch (Dates.getDateType(date)) {
                case 'date':
                    return date + DateFormat.START_HOUR;
                case 'datetime': {
                    const splitted = date.split(' ');
                    const hour = this.roundToNearestHour(splitted[1]);
                    if (!hour) return null;
                    return splitted[0] + ' ' + hour;
                }
                case 'hour':
                    return this.roundToNearestHour(date);
                default:
                    throw new Error('Invalid date type: ' + date);
            }
        }
        if (this.hasTime(date)) return formatFns(date, 'HH:mm:ss');

        const stringy = this.format(date, DateFormat.DATETIME_01).split(' ');
        const hour = this.roundToNearestHour(stringy[1]);

        if (!hour) return null;
        return stringy[0] + ' ' + hour;
    }

    static hasTime(date: Date | string, time = '00:00'): boolean {
        const [m, s] = time.split(':');
        if (typeof date === 'string') {
            switch (Dates.getDateType(date)) {
                case 'date': {
                    return false;
                }
                case 'datetime': {
                    const time = date.split(' ')[1].split(':');
                    if (time.length !== 3) return false;
                    return time[1] === m && time[2] === s;
                }
                case 'hour': {
                    const time = date.split(':');
                    if (time.length !== 3) return false;
                    return time[1] === m && time[2] === s;
                }
                default:
                    throw new Error('Invalid date type: ' + date);
            }
        }
        return date.getMinutes() === Number(m) && date.getSeconds() === Number(s);
    }

    static roundToNearestHour(timeStr: string): string | null {
        const [h, m, s] = timeStr.split(':').map(Number);
        if (isNaN(h) || isNaN(m) || isNaN(s) || h > 24 || m > 59 || s > 59) {
            return null;
        }

        if (h === 24) {
            return '23:59:59';
        }

        // Redondeo: si los minutos >= 30, sube a la siguiente hora
        const roundedHour = m >= 30 ? h + 1 : h;

        // Crear una fecha base con la hora redondeada
        return `${String(roundedHour).padStart(2, '0')}:00:00`;
    }

    static formatRange(value: DateRange<Date | null | undefined> | null, alwaysAddYear = false): string {
        const startDate = value?.start;
        const endDate = value?.end;

        if (isNil(startDate) || !isValid(startDate) || isNil(endDate) || !isValid(endDate)) {
            return '';
        }

        const format = DateFormat.DATE_04;
        const startDateFormatted = Dates.format(startDate, format);

        if (startDate.getFullYear() === endDate.getFullYear()) {
            const concat =
                endDate.getFullYear() !== new Date().getFullYear() || alwaysAddYear ? `, ${endDate.getFullYear()}` : '';

            if (startDate.getMonth() === endDate.getMonth() && startDate.getDate() === endDate.getDate()) {
                return `${startDateFormatted}${concat}`;
            }

            if (startDate.getMonth() === endDate.getMonth()) {
                return `${startDateFormatted} - ${Dates.format(endDate, 'd')}${concat}`;
            }

            return `${startDateFormatted} - ${Dates.format(endDate, format)}${concat}`;
        }

        return `${Dates.format(startDate, DateFormat.DATE_03)} - ${Dates.format(endDate, DateFormat.DATE_03)}`;
    }

    /**
     * Obtains the type of date according to the structure of the entered string
     *
     * @param value type string, example: "2021-01-01", "22:48:15" "2021-01-01 22:48:15"
     * @returns "date", "hour", "datetime" or null
     */
    static getDateType(value?: string | null): DateType | null {
        if (!value) return null;

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        const hourRegex = /^\d{2}:\d{2}:\d{2}$/;
        const dateTimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}.*$/;
        const dateTimeTRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.*$/;

        if (dateRegex.test(value)) return 'date';
        if (hourRegex.test(value)) return 'hour';
        if (dateTimeRegex.test(value)) return 'datetime';
        if (dateTimeTRegex.test(value)) return 'datetime';

        return null;
    }

    static getTimeZone(): string {
        return new Date().toString().match(/([-+][0-9]+)\s/)![1];
    }

    /**
     * Checks if a date is between two given dates (inclusive).
     * @param dateToCheck The date to check.
     * @param startDate The start date of the range.
     * @param endDate The end date of the range.
     * @param options - Options to include or exclude the start and end dates.
     * @returns `true` if `dateToCheck` is between `startDate` and `endDate`, `false` otherwise.
     */
    static isBetweenDates(
        dateToCheck: Date,
        startDate: Date,
        endDate: Date,
        options: { inclusiveStart?: boolean; inclusiveEnd?: boolean } = {}
    ): boolean {
        if (!isValid(dateToCheck) || !isValid(startDate) || !isValid(endDate)) return false;
        const { inclusiveStart = false, inclusiveEnd = false } = options;

        return (
            (inclusiveStart ? dateToCheck >= startDate : dateToCheck > startDate) &&
            (inclusiveEnd ? dateToCheck <= endDate : dateToCheck < endDate)
        );
    }

    static toDate(value: Date | string | null | undefined): Date | null {
        if (value === null || value === undefined) return null;

        if (typeof value === 'string') {
            switch (Dates.getDateType(value)) {
                case 'date':
                    return new Date(value + DateFormat.START_HOUR);
                case 'datetime':
                    return new Date(value);
                default:
                    return null;
            }
        }

        return value;
    }

    /**
     * @param type type "start" | "end"
     * @param value type date | string, example: "2021-01-01" or "2021-01-01 00:00:00"
     * @returns string, example: 2021-01-01 00:00:00 or 2021-01-01 23:59:59
     */
    static startOrEnd(type: 'start' | 'end', value?: string | Date | null): string {
        if (!value) return '';

        if (typeof value === 'string') {
            switch (Dates.getDateType(value)) {
                case 'date':
                    value = new Date(value + DateFormat.START_HOUR);
                    break;
                case 'datetime':
                    value = new Date(value);
                    break;
                default:
                    return '';
            }
        }

        switch (type) {
            case 'start':
                return Dates.format(value, DateFormat.DATE_01) + DateFormat.START_HOUR;
            case 'end':
                return Dates.format(value, DateFormat.DATE_01) + DateFormat.END_HOUR;
        }
    }

    /**
     * Returns the start of the day for a given date or string.
     * @param value type date | string, example: "2021-01-01" or "2021-01-01 00:00:00"
     * @returns string, example: 2021-01-01 00:00:00
     */
    static startOfDay(value?: string | Date | null): string {
        return Dates.startOrEnd('start', value);
    }

    /**
     * Returns the end of the day for a given date or string.
     * @param value type date | string, example: "2021-01-01" or "2021-01-01 00:00:00"
     * @returns string, example: 2021-01-01 23:59:59
     */
    static endOfDay(value?: string | Date | null): string {
        return Dates.startOrEnd('end', value);
    }

    static unformat(value: string, format: keyof typeof DateFormat | string): Date | null {
        if (!value) return null;

        const locale: Locale = getLocaleLanguage();

        if (format in DateFormat) {
            return parse(value, DateFormat[format as keyof typeof DateFormat], new Date(), { locale: locale });
        }

        return parse(value, format, new Date(), { locale: locale });
    }

    /**
     * Checks if the current date is after the middle of the year
     * @returns boolean
     */
    static isAfterMidYear(): boolean {
        const date = new Date();
        const midYear = new Date(date.getFullYear(), 6, 1);
        return isAfter(date, midYear);
    }

    static setMidDay(date: Date): Date {
        date.setHours(12, 0, 0, 0);
        return date;
    }

    static isLastSecondOfDay(value: Date): boolean {
        return Dates.format(value, DateFormat.HOUR_01) === '23:59:59';
    }
}

export enum DateFormat {
    HOUR_01 = 'HH:mm:ss',
    HOUR_02 = 'hh:mm:ss a',
    HOUR_03 = 'HH:mm',
    DATE_01 = 'yyyy-MM-dd',
    DATE_02 = 'dd/MM/yyyy',
    DATE_03 = 'MMM d, yyyy',
    DATE_04 = 'MMM d',
    DATE_05 = 'EE, d',
    DATE_06 = 'yyyy-MM',
    DATE_07 = 'MMMM yyyy',
    DATE_08 = 'eeee, d MMMM yyyy',
    YEAR_01 = 'yyyy',
    DATETIME_01 = 'yyyy-MM-dd HH:mm:ss',
    DATETIME_02 = 'yyyy-MM-dd hh:mm:ss a',
    DATETIME_03 = 'dd/MM/yyyy HH:mm:ss',
    DATETIME_04 = 'dd/MM/yyyy hh:mm:ss a',
    DATETIME_05 = 'MMM d, yyyy HH:mm:ss',
    DATETIME_06 = 'MMM d, yyyy hh:mm:ss a',
    START_HOUR = ' 00:00:00',
    END_HOUR = ' 23:59:59',
    MIDDLE_HOUR = ' 12:00:00',
}
