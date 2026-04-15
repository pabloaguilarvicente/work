import { FaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import {
    BarData,
    RequiredValuePerDateChange,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { padWithZeros } from '@shared/functions/array-utils';
import { differenceInDays, isAfter, isBefore } from 'date-fns';

export function splitAvailable(
    available: number[],
    dateRange: DateRange<string>
): {
    past: number[];
    current: number[];
} {
    const startDate = new Date(dateRange.start + DateFormat.START_HOUR);

    const endDate = new Date(dateRange.end + DateFormat.END_HOUR);

    const today = new Date();
    let currentAvailable: number[] = [];
    let pastAvailable: number[] = [];

    if (!isAfter(today, startDate)) {
        currentAvailable = available;
    } else if (!isBefore(today, endDate)) {
        pastAvailable = available;
    } else {
        const middleToday = Dates.setMidDay(today);
        let diff = differenceInDays(middleToday, startDate);
        if (isAfter(today, middleToday)) {
            diff += 1;
        }

        pastAvailable = available.slice(0, diff);
        currentAvailable = available.slice(diff);
    }

    return {
        past: padWithZeros(pastAvailable, available.length, 'right'),
        current: padWithZeros(currentAvailable, available.length, 'left'),
    };
}

/**
 * Simply computes the available, occupied and error (overselling) of a day
 * @param dayAvailability : FaceAvailability - Day availability
 * @returns : {available: number, occupied: number, error: number}
 */
export function getAvailabilityProperties(dayAvailability: FaceAvailability): {
    available: number;
    occupied: number;
    error: number;
} {
    const { total_seconds, available_seconds } = dayAvailability;
    if (available_seconds < 0) {
        return {
            available: 0,
            occupied: total_seconds,
            error: Math.abs(available_seconds),
        };
    }
    return {
        available: available_seconds,
        occupied: total_seconds - available_seconds,
        error: 0,
    };
}

/**
 * Use the required seconds per date and the availability of each date to compute how much available, occupied, error
 * and required seconds per date exists.
 * @param date : Date - Date to be analized
 * @param secondsPerArt : RequiredValuePerDateChange - Required seconds per date per each art assigned to the face.
 * Its the source where the required seconds per date are obtained
 * @param availabilityKeyed : Record<string, FaceAvailability> - Keyed availability per date. Its the source where the available seconds per date are obtained
 * @returns : BarData - Available, occupied, error, required seconds per date
 */
export function manageBarDataPerDay(
    date: Date,
    secondsPerArt: RequiredValuePerDateChange,
    availabilityKeyed: Record<string, FaceAvailability>
): BarData | undefined {
    const dateStringy = Dates.format(date, DateFormat.DATE_01);
    const dayAvailability = availabilityKeyed[dateStringy];

    if (!dayAvailability || dayAvailability.total_seconds === 0) {
        return undefined;
    }

    const secondsPerArtThisDate = secondsPerArt[dateStringy];

    if (!secondsPerArtThisDate) {
        return;
    }

    const { total_seconds, available_seconds } = dayAvailability;

    let totalCurrent = 0;

    Object.values(secondsPerArtThisDate).forEach((seconds) => {
        totalCurrent += seconds.current;
    });

    // Lo que ya tienen ocupado
    const occupied = total_seconds - available_seconds;

    // Lo que este arte está solicitando
    const required = totalCurrent;

    // Lo que queda libre después de restar lo solicitado
    let available = available_seconds - required;

    let error = 0;

    // Si queda negativo, hay sobreventa
    if (available < 0) {
        error = Math.abs(available);
        available = 0;
    }

    return { available, occupied, error, required };
}

export function getMaxValueByType(saleType: FaceSaleType, settings: FaceSettings): number | undefined {
    if (saleType === FaceSaleType.SCREEN_PERCENTAGE) {
        return 100;
    }

    if (saleType === FaceSaleType.REPRODUCTION) {
        return Math.trunc(86400 / settings.arts_minimum_duration);
    }

    if (saleType === FaceSaleType.IMPRESSION) {
        return settings.impacts_per_day * 24;
    }

    if (saleType === FaceSaleType.SLOT) {
        return 86400 / (settings.guaranteed_reproductions * settings.arts_minimum_duration);
    }

    return undefined;
}
