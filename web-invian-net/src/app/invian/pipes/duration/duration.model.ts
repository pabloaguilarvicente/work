/* eslint-disable @typescript-eslint/no-explicit-any */
import { getLocaleLanguage } from '@core/translate/translate.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { addSeconds, DurationUnit, format, formatDuration, intervalToDuration, isBefore, startOfDay } from 'date-fns';
import { isNil, isString } from 'lodash-es';

export interface DurationOptions {
    formatAmount?: number;
    format?: 'long' | 'short';
}

export class Duration {
    /**
     * Convert seconds to readable time.
     * @example
     * convertSecondsToReadableTime(3670) // 1 hour 1 minute 10 seconds
     * convertSecondsToReadableTime(3670, 2) // 1 hour 1 minute
     *
     * @param value : number | string - Seconds to convert to readable time
     * @param formatAmount : DurationOptions - Defines format and format amount
     * @returns : string - Readable time
     */
    static convertSecondsToReadableTime(
        value?: number | string,
        options: DurationOptions = {
            format: 'long',
            formatAmount: 3,
        }
    ): string {
        if (value === undefined) return '';
        if (typeof value === 'string') {
            value = parseInt(value);
        }
        if (isNaN(value)) return '';

        if (options.format === 'short') {
            let formatter = '';
            if (value < 600) formatter = 'm:ss';
            if (value >= 600 && value < 3600) formatter = 'mm:ss';
            if (value >= 3600) formatter = 'H:mm:ss';

            return format(addSeconds(startOfDay(new Date()), value), formatter);
        }

        return Duration.convertRangeToReadableTime(new Date(), new Date(), value, options.formatAmount);
    }

    /**
     * Convert a range of dates to readable time.
     * @example
     * convertRangeToReadableTime(new Date(2024,3,2), new Date(2024,5,2)) // 2 month
     * convertRangeToReadableTime(new Date(2024,3,10, 10, 0, 0), new Date(2024,3,10, 11, 1, 0)) // 1 hour 1 minute
     * convertRangeToReadableTime('2024-05-03T00:00:00', '2024-05-10T23:59:59') // 7 days 23 hours 59 minutes 59 seconds
     * convertRangeToReadableTime('2024-05-03T00:00:00', '2024-05-10T23:59:59', 1) // 8 days
     *
     * @param start : string | Date | null - Start date of the range
     * @param end : string | Date | null - End date of the range
     * @param addedSeconds: number - Add seconds to the end date to include the last second
     * @param formatAmount : number - Amount of units to show in the result
     * @returns : string - Readable time
     */
    static convertRangeToReadableTime(
        start?: string | Date | null,
        end?: string | Date | null,
        addedSeconds = 0,
        formatAmount = 3
    ): string {
        if (isNil(start) || isNil(end)) return '';

        let startDate: Date = new Date();
        let endDate: Date = new Date();

        if (isString(start)) {
            switch (Dates.getDateType(start)) {
                case 'datetime':
                    startDate = new Date(start);
                    break;
                case 'date':
                    startDate = new Date(start + DateFormat.START_HOUR);
                    break;
                case 'hour':
                    if (!start.startsWith('T')) {
                        start = 'T' + start;
                    }
                    startDate = new Date(this.getDate(end) + start);
                    break;
            }
        } else {
            startDate = start;
        }

        if (isString(end)) {
            switch (Dates.getDateType(end)) {
                case 'datetime':
                    endDate = new Date(end);
                    break;
                case 'date':
                    endDate = new Date(end + DateFormat.END_HOUR);
                    break;
                case 'hour':
                    if (!end.startsWith('T')) {
                        end = 'T' + end;
                    }
                    endDate = new Date(this.getDate(start) + end);
                    break;
            }
        } else {
            endDate = end;
        }

        if (addedSeconds > 0) {
            endDate = addSeconds(endDate, addedSeconds);
        }

        // If the start date is after the end date, we return a 0 seconds duration
        if (!isBefore(startDate, endDate)) {
            return formatDuration(
                { seconds: 0 },
                {
                    format: ['seconds'],
                    locale: getLocaleLanguage(),
                    zero: true,
                }
            );
        }

        const duration: any = intervalToDuration({ start: startDate, end: endDate });

        const formatValues: DurationUnit[] = [];

        // Add the units to the formatValues array
        for (const value of ['years', 'months', 'days', 'hours', 'minutes', 'seconds'] as DurationUnit[]) {
            if (duration[value] === 0 || isNil(duration[value])) continue;
            formatValues.push(value);
            if (formatValues.length === formatAmount) break;
        }

        const customFormat = formatDuration(duration, {
            format: formatValues,
            locale: getLocaleLanguage(),
            zero: formatValues[0] === 'seconds' && duration['seconds'] === 0,
        });

        return customFormat;
    }

    /**
     * Get the date from a string or a Date object. If its not possible to get the date, it will return the current date.
     * @param value : string | Date - Date to get the date from
     * @returns string - Date in the format 'YYYY-MM-DD'
     */
    private static getDate(value: string | Date): string {
        return Dates.format(value, DateFormat.DATE_01) || Dates.format(new Date(), DateFormat.DATE_01);
    }
}
