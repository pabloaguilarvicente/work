import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import {
    addDays,
    addMonths,
    differenceInDays,
    isAfter,
    isBefore,
    isFuture,
    isToday,
    startOfDay,
    subDays,
} from 'date-fns';
import { sum, sumBy } from 'lodash-es';

/**
 * Compute the face availability data as available seconds, available percentage and average reproduction per day.
 * @remarks This functions ignores if the avaialability cames from a past date. It will calculate the available_percentage based on the
 * availability gived by the API. Past dates should be considered as 0% available.
 *
 * @param faceAvailabilityArr : FaceAvailability[] - array of face availability to calculate the available seconds and percentage
 * @param faceSettings : FaceSettings - face settings
 * @param rangeDate : DateRange<string> - range of dates to calculate the average reproduction per day
 * @returns UnitFaceAvailability - face availability data
 */

export function computeFaceAvailabilityData(
    faceAvailabilityArr: FaceAvailability[],
    faceSettings?: Partial<FaceSettings>,
    rangeDate?: DateRange<string>,
    faceType?: 'static' | 'digital' | 'mixed'
): UnitFaceAvailability {
    if (faceAvailabilityArr.length === 0) {
        return {
            availability: faceAvailabilityArr,
            total_seconds: 0,
            available_seconds: 0,
            available_percentage: 0,
            average_reproduction_per_day: 0,
        };
    }

    const total_seconds = sumBy(faceAvailabilityArr, 'total_seconds');

    const available_seconds = sumBy(faceAvailabilityArr, 'available_seconds');
    const available_percentage = computeAvailabilityPercentage(faceAvailabilityArr);

    if (!rangeDate) {
        return {
            availability: faceAvailabilityArr,
            total_seconds: total_seconds,
            available_seconds: available_seconds,
            available_percentage: available_percentage,
        };
    }

    let availabilityType: AvailabilityType | undefined = undefined;
    const onlyFuture = faceAvailabilityArr.filter((availability) =>
        isFuture(new Date(availability.date + DateFormat.END_HOUR))
    );

    const lowerThaMinAvailability = onlyFuture.filter(
        (availability) =>
            availability.available_seconds < (faceType === 'static' ? 1 : faceSettings?.arts_minimum_duration || 1)
    );

    if (lowerThaMinAvailability.length > 0 && lowerThaMinAvailability.length < onlyFuture.length) {
        availabilityType = AvailabilityType.PARTIAL;
    }

    if (lowerThaMinAvailability.length === 0) {
        availabilityType = AvailabilityType.TOTAL;
    }

    return {
        availability: faceAvailabilityArr,
        total_seconds: total_seconds,
        available_seconds: available_seconds,
        available_percentage: available_percentage,
        average_reproduction_per_day: Math.round(
            (faceSettings?.guaranteed_reproductions ?? 1) /
                (differenceInDays(new Date(rangeDate.end), new Date(rangeDate.start)) + 1)
        ),
        availability_type: availabilityType,
    };
}

export function computeAvailabilityPercentage(availability: FaceAvailability[]): number {
    const availablePercentageArray = availability
        .filter((value: FaceAvailability) => {
            const dateD = new Date(value.date + DateFormat.START_HOUR);
            return isFuture(dateD) || isToday(dateD);
        })
        .map((face: FaceAvailability) => {
            if (!face.available || face.total_seconds <= 0) {
                return 0;
            }
            return Math.round((face.available_seconds / face.total_seconds) * 100);
        });
    if (availablePercentageArray.length <= 0) return 0;

    return Math.round(sum(availablePercentageArray) / availablePercentageArray.length);
}

/**
 * Split the range of dates into two ranges, one is the range of dates
 * from the start date to the day before today and
 * the other is from the current date to the end date
 * @param start : Date - start date
 * @param end : Date - end date
 * @returns
 */
export function splitRangeDates(start: string | Date, end: string | Date): (DateRange<string> | null)[] {
    const limitDate = subDays(startOfDay(new Date()), 1);

    if (typeof start === 'string') {
        start = new Date(Dates.startOrEnd('start', start));
    }

    if (typeof end === 'string') {
        end = new Date(Dates.startOrEnd('end', end));
    }

    //Past and Future
    if (compareDays(limitDate, start) >= 0 && compareDays(limitDate, end) < 0) {
        return [
            {
                start: Dates.format(start, DateFormat.DATE_01),
                end: Dates.format(limitDate, DateFormat.DATE_01),
            },
            {
                start: Dates.format(addDays(limitDate, 1), DateFormat.DATE_01),
                end: Dates.format(end, DateFormat.DATE_01),
            },
        ];
    }

    //Future
    if (compareDays(limitDate, start) < 0) {
        return [
            null,
            {
                start: Dates.format(start, DateFormat.DATE_01),
                end: Dates.format(end, DateFormat.DATE_01),
            },
        ];
    }

    //Past
    if (compareDays(limitDate, end) >= 0) {
        return [
            {
                start: Dates.format(start, DateFormat.DATE_01),
                end: Dates.format(end, DateFormat.DATE_01),
            },
            null,
        ];
    }

    return [null, null];
}

// Split the range of dates into chunks of 6 months, separating past and future dates
export function splitRangeDatesInChunks(
    start: string | Date,
    end: string | Date
): { past: DateRange<string>[]; future: DateRange<string>[] } {
    const now = startOfDay(new Date());
    const limitDate = subDays(now, 1);

    // Normalize string inputs to Date objects
    if (typeof start === 'string') {
        start = new Date(Dates.startOrEnd('start', start));
    }
    if (typeof end === 'string') {
        end = new Date(Dates.startOrEnd('end', end));
    }

    let past: DateRange<string>[] = [];
    let future: DateRange<string>[] = [];

    // Entire range is in the past
    if (compareDays(end, limitDate) <= 0) {
        past = splitIntoChunks(start, end, 6);
    }
    // Entire range is in the future
    else if (compareDays(start, now) >= 0) {
        future = splitIntoChunks(start, end, 6);
    }
    // Mixed range (part past, part future)
    else {
        past = splitIntoChunks(start, limitDate, 6);
        future = splitIntoChunks(now, end, 6);
    }

    return { past, future };
}

// Compare two dates ignoring the time
function compareDays(date1: Date, date2: Date): number {
    const day1 = startOfDay(date1);
    const day2 = startOfDay(date2);

    if (isBefore(day1, day2)) {
        return -1;
    }

    if (isAfter(day1, day2)) {
        return 1;
    }

    return 0;
}

// Helper: split a range into chunks of N months
function splitIntoChunks(start: Date, end: Date, months: number): DateRange<string>[] {
    const chunks: DateRange<string>[] = [];
    let cursor = new Date(start);

    while (compareDays(cursor, end) <= 0) {
        const chunkStart = cursor;
        const next = addMonths(chunkStart, months);
        const chunkEnd = compareDays(next, end) <= 0 ? next : end;

        chunks.push({
            start: Dates.format(chunkStart, DateFormat.DATE_01),
            end: Dates.format(chunkEnd, DateFormat.DATE_01),
        });

        // move to next day to avoid overlap
        cursor = addDays(chunkEnd, 1);
    }

    return chunks;
}

export function parseAvailability(availability: FaceAvailability): FaceAvailability {
    if (availability.total_seconds <= 1) return availability;

    const customTotalSeconds = fixSeconds(availability.total_seconds);

    return {
        ...availability,
        available_seconds: availability.available_seconds + (customTotalSeconds - availability.total_seconds),
        total_seconds: customTotalSeconds,
    };
}

export function fixSeconds(seconds: number): number {
    const closest1Hour = Math.round(seconds / 3600) * 3600;

    if (Math.abs(closest1Hour - seconds) <= 2) {
        return closest1Hour;
    }
    return seconds;
}

export function computeOccupiedSeconds(totalSeconds: number, availableSeconds: number | undefined): number {
    if (availableSeconds === undefined || availableSeconds <= 0) return totalSeconds;

    return totalSeconds - availableSeconds;
}

export interface UnitFaceAvailability {
    availability: FaceAvailability[];
    total_seconds: number;
    available_seconds: number;
    available_percentage: number;
    average_reproduction_per_day?: number;
    availability_type?: AvailabilityType;
}

export interface FaceAvailability {
    date: string;
    total_seconds: number;
    available_seconds: number;
    available: boolean;
    units_faces_id: number;
    updated_at: string;
}

export enum AvailabilityType {
    TOTAL = 'total',
    PARTIAL = 'partially',
}
