import { Pipe, PipeTransform } from '@angular/core';
import { Languages } from '@core/translate/translate.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { TranslateService } from '@ngx-translate/core';
import { addHours, addMinutes, differenceInSeconds, isBefore } from 'date-fns';
import { isNil, isString } from 'lodash-es';

interface TimeAgoOptions {
    checkTimezone?: boolean;
    maxToday?: boolean;
    minToday?: boolean;
}

@Pipe({
    name: 'timeAgo',
    standalone: true,
})
export class InvianTimeAgoPipe implements PipeTransform {
    /**
     * constructor
     */
    constructor(private translateService: TranslateService) {}

    transform(value: Date | string | undefined | null, options?: TimeAgoOptions): string {
        if (isNil(value)) {
            return this.translateService.instant('never.label');
        }

        if (isString(value)) {
            value = this.parseStringDateToDate(value);
        }

        if (this.isInvalidDate(value)) {
            return this.translateService.instant('never.label');
        }

        if (options?.checkTimezone) {
            const tz = Dates.getTimeZone();
            value = this.addTimeZone(value, tz);
        }

        const pastOrFuture = isBefore(value, new Date()) ? 'past' : 'future';

        const diff = Math.abs(differenceInSeconds(new Date(), value));

        if (options?.maxToday && pastOrFuture === 'future') {
            return this.translateService.instant('now.label').toLowerCase();
        }

        if (options?.minToday && pastOrFuture === 'past') {
            return this.translateService.instant('now.label').toLowerCase();
        }

        if (diff === 0) return this.translateService.instant('now.label').toLowerCase();

        const timeLimits = new Map<number, Intl.RelativeTimeFormatUnit>([
            [1, 'second'],
            [60, 'minute'],
            [3600, 'hour'],
            [86400, 'day'],
            [2_592_000, 'month'],
            [31_536_000, 'year'],
        ]);

        const timeLimitsKeys = Array.from(timeLimits.keys());

        for (let i = 1; i < timeLimitsKeys.length; i++) {
            if (timeLimitsKeys[i - 1] <= diff && diff < timeLimitsKeys[i]) {
                return this.getRelativeTime(
                    pastOrFuture,
                    diff,
                    timeLimitsKeys[i - 1],
                    timeLimits.get(timeLimitsKeys[i - 1])!
                );
            }
        }

        return this.getRelativeTime(pastOrFuture, diff, 31_536_000, 'year');
    }

    private addTimeZone(value: Date, timezone: string): Date {
        if (!timezone || timezone.length !== 5) return value;

        const hours = parseInt(timezone.slice(1, 3), 10);
        const minutes = parseInt(timezone.slice(3, 5), 10);

        if (timezone[0] === '+') {
            value = addHours(value, hours);
            value = addMinutes(value, minutes);
        } else if (timezone[0] === '-') {
            value = addHours(value, -hours);
            value = addMinutes(value, -minutes);
        }

        return value;
    }

    /**
     * Converts the time to a relative time
     * @param pastOrFuture : 'past' | 'future' - Whether the time is in the past or future
     * @param diff : number - The difference in seconds between the current time and the time parameter
     * @param timeLimit : number - The time limit in seconds
     * @param timeFormat : Intl.RelativeTimeFormatUnit - The time format
     * @returns string - The relative time
     */
    private getRelativeTime(
        pastOrFuture: 'past' | 'future',
        diff: number,
        timeLimit: number,
        timeFormat: Intl.RelativeTimeFormatUnit
    ): string {
        const currentLang = Languages.getLanguage().toLowerCase();
        const rtf = new Intl.RelativeTimeFormat(currentLang, { numeric: 'auto' });

        if (pastOrFuture === 'past') {
            const time = Math.ceil(diff / timeLimit);
            return rtf.format(-time, timeFormat);
        }

        if (pastOrFuture === 'future') {
            const time = Math.ceil(diff / timeLimit);
            return rtf.format(time, timeFormat);
        }

        return '';
    }

    private parseStringDateToDate(value: string): Date {
        switch (Dates.getDateType(value)) {
            case 'date':
                return new Date(value + DateFormat.START_HOUR);
            case 'datetime':
                return new Date(value);
            case 'hour':
                return new Date(Dates.format(new Date(), DateFormat.DATE_01) + 'T' + value);
        }

        return new Date();
    }

    private isInvalidDate(date: Date): boolean {
        return isNaN(date.getTime());
    }
}
