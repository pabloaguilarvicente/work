import { UnitFaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import {
    getDatesFromWeekdays,
    getWeekDays,
    stringToWeekDayAbbr,
} from '@invian/components/day-selector/day-select.model';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange } from '@invian/pipes/dates/dates.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { OpportunityLockedFaceType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import {
    ArtSchedule,
    flattenDatesAndDays,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { getArtDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { isAfter, startOfDay } from 'date-fns';
import { isEqual, sum } from 'lodash';

export interface SaleTypeCalculationParameters {
    artDuration?: number;
    impactsPerHour?: number;
    guaranteedReproductions?: number;
    artMinimumDuration?: number;
    maxTotalSeconds?: number;
}

export function toReproductions(
    fromSaleType: FaceSaleType,
    value: number,
    parameters: SaleTypeCalculationParameters
): number {
    switch (fromSaleType) {
        // Reproductions
        case FaceSaleType.REPRODUCTION: {
            return value;
        }

        // Impressions
        case FaceSaleType.IMPRESSION: {
            const hour = 3600;
            if (!parameters.artDuration || !parameters.impactsPerHour) {
                return 0;
            }
            return Math.trunc((value * hour) / (parameters.impactsPerHour * parameters.artDuration));
        }

        // Screen Percentage
        case FaceSaleType.SCREEN_PERCENTAGE:
            if (!parameters.artDuration || !parameters.maxTotalSeconds) {
                return 0;
            }
            return Math.trunc((value * parameters.maxTotalSeconds) / (100 * parameters.artDuration) + 1e-9);

        // Slots
        case FaceSaleType.SLOT: {
            const { artMinimumDuration, guaranteedReproductions, artDuration } = parameters;
            if (!artMinimumDuration || !guaranteedReproductions || !artDuration) {
                return 0;
            }

            return Math.trunc((value * artMinimumDuration * guaranteedReproductions) / artDuration + 1e-9);
        }

        // Seconds
        case FaceSaleType.SECONDS: {
            const { artDuration } = parameters;
            if (!artDuration) {
                return 0;
            }
            return Math.trunc(value / artDuration);
        }

        default:
            return 0;
    }
}

export function fromReproductions(
    toSaleType: FaceSaleType,
    value: number,
    parameters: SaleTypeCalculationParameters
): number {
    switch (toSaleType) {
        case FaceSaleType.REPRODUCTION: {
            return Math.trunc(value);
        }

        case FaceSaleType.IMPRESSION: {
            const hour = 3600;
            if (!parameters.artDuration || !parameters.impactsPerHour) {
                return 0;
            }
            return Math.round(((value * parameters.artDuration) / hour) * parameters.impactsPerHour);
        }

        case FaceSaleType.SCREEN_PERCENTAGE:
            if (!parameters.artDuration || !parameters.maxTotalSeconds) {
                return 0;
            }
            return ((value * parameters.artDuration) / parameters.maxTotalSeconds) * 100;

        case FaceSaleType.SLOT: {
            const { artMinimumDuration, guaranteedReproductions, artDuration } = parameters;

            if (!artMinimumDuration || !guaranteedReproductions || !artDuration) {
                return 0;
            }
            return (value * artDuration) / (artMinimumDuration * guaranteedReproductions);
        }

        case FaceSaleType.SECONDS: {
            const { artDuration } = parameters;
            if (!artDuration) {
                return 0;
            }
            return Math.round(value * artDuration);
        }

        default:
            return 0;
    }
}

export function fromSeconds(
    toSaleType: FaceSaleType,
    seconds: number,
    parameters: SaleTypeCalculationParameters
): number {
    switch (toSaleType) {
        case FaceSaleType.REPRODUCTION: {
            const { artDuration } = parameters;
            if (!artDuration) return 0;
            return Math.trunc(seconds / artDuration);
        }

        case FaceSaleType.IMPRESSION: {
            const { artDuration, impactsPerHour } = parameters;
            if (!artDuration || !impactsPerHour) return 0;
            return Math.round((seconds * impactsPerHour) / 3600);
        }

        case FaceSaleType.SCREEN_PERCENTAGE: {
            const { artDuration, maxTotalSeconds } = parameters;
            if (!artDuration || !maxTotalSeconds) return 0;
            return (seconds * 100) / maxTotalSeconds;
        }

        case FaceSaleType.SLOT: {
            const { artMinimumDuration, guaranteedReproductions } = parameters;
            if (!artMinimumDuration || !guaranteedReproductions) return 0;
            return parseFloat((seconds / (artMinimumDuration * guaranteedReproductions)).toFixed(1));
        }

        case FaceSaleType.SECONDS: {
            return seconds;
        }

        default:
            return 0;
    }
}

export function toSeconds(toSaleType: FaceSaleType, value: number, parameters: SaleTypeCalculationParameters): number {
    switch (toSaleType) {
        case FaceSaleType.SECONDS:
            return value;

        case FaceSaleType.REPRODUCTION: {
            const { artDuration } = parameters;
            if (!artDuration) return 0;
            return artDuration * value;
        }

        case FaceSaleType.IMPRESSION: {
            const { artDuration, impactsPerHour } = parameters;
            if (!artDuration || !impactsPerHour) return 0;
            return (value * 3600) / impactsPerHour;
        }

        case FaceSaleType.SCREEN_PERCENTAGE: {
            const { artDuration, maxTotalSeconds } = parameters;
            if (!artDuration || !maxTotalSeconds) return 0;
            return (value * maxTotalSeconds) / 100;
        }

        case FaceSaleType.SLOT: {
            const { artMinimumDuration, guaranteedReproductions } = parameters;
            if (!artMinimumDuration || !guaranteedReproductions) return 0;
            return value * artMinimumDuration * guaranteedReproductions;
        }

        default:
            return 0;
    }
}

export function computeCalculationParams(
    settings: FaceSettings,
    availability: UnitFaceAvailability,
    durationKey: string,
    sdFaceArtDate?: SDFaceArtDates
) {
    const maxTotalSeconds = getTotalSeconds(availability);

    const artDuration = sdFaceArtDate
        ? getArtDuration(sdFaceArtDate, {
              artKey: durationKey.split('.')[0] as 'art' | 'art_temporary',
              fallbackDuration: settings.arts_minimum_duration,
          })
        : settings.arts_minimum_duration;

    return {
        artDuration: artDuration,
        artMinimumDuration: settings.arts_minimum_duration,
        impactsPerHour: settings.impacts_per_day,
        guaranteedReproductions: settings.guaranteed_reproductions,
        maxTotalSeconds: isFinite(maxTotalSeconds) ? maxTotalSeconds : undefined,
    };
}

/**
 * Distribute the value between the portions, each portion will receive a rounded part of the value, and the last
 * one will have the same rounded part but adding or subtracting the missing or extra value
 * @param num : number - The number to distribute
 * @param portions : number - The number of portions
 * @param options.proportions : number[] - The proportions to distribute the value, if not provided, the value will be distributed equally
 * @param options.round : boolean - If the value should be rounded or not
 * @returns
 * An array with the number distributed in the portions and following the proportions, if they are provided
 */
export function distributeValue(
    num: number,
    portions: number,
    options: {
        proportions?: number[];
        fixedWith?: number;
    }
): number[] {
    const result = Array(portions).fill(0);

    if (portions === 0) {
        return [num];
    }

    // Si no se proporciona el array de proporciones, distribuir equitativamente
    if (!options.proportions) {
        options.proportions = Array(portions).fill(1);
    }

    // Validar que el array de proporciones coincida con la cantidad de porciones
    if (options.proportions.length !== portions) {
        return result;
    }

    const totalProportions = sum(options.proportions) || 1;

    let remaining = 0;

    for (let i = 0; i < portions; i++) {
        const realValue = (options.proportions[i] / totalProportions) * num;
        const roundedValue = parseFloat(realValue.toFixed(options.fixedWith ?? 0));
        remaining += realValue - roundedValue;

        result[i] = roundedValue;
    }

    const addRemaining = result[portions - 1] + remaining;

    result[portions - 1] = parseFloat(addRemaining.toFixed(options.fixedWith ?? 0));

    return result;
}

/**
 * Calculates the minimum available seconds from a given unit availability,
 * optionally considering a custom schedule with specific days or dates.
 *
 * @param faceAvailability - The unit face availability data.
 * @param customSchedule - (Optional) A partial schedule specifying days or specific dates.
 * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
 * @returns The minimum number of available seconds or 0 if none are available.
 */
export function getAvailableSeconds(
    faceAvailability: UnitFaceAvailability,
    customSchedule?: Partial<ArtSchedule>[],
    faces_lock_type?: OpportunityLockedFaceType
): number {
    if (!faceAvailability.availability.length) return 0;

    const isDateIncluded = createDateInclusionChecker(customSchedule, faceAvailability);

    const availableSecondsList = faceAvailability.availability
        .filter(
            (a) =>
                a.total_seconds > 0 &&
                (faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL ? true : a.available_seconds > 0) &&
                isDateIncluded(a.date)
        )
        .map((a) =>
            faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL ? a.total_seconds : a.available_seconds
        );

    const availableSeconds = availableSecondsList.length > 0 ? Math.max(...availableSecondsList) : 0;

    return isFinite(availableSeconds) ? availableSeconds : 0;
}

/**
 * Calculates the maximum total seconds from a given unit availability,
 * optionally considering a custom schedule with specific days or dates.
 *
 * @param availability - The unit face availability data.
 * @param customSchedule - (Optional) A partial schedule specifying days or specific dates.
 * @returns The minimum number of available seconds or 0 if none are available.
 */
export function getTotalSeconds(availability: UnitFaceAvailability, customSchedule?: Partial<ArtSchedule>[]): number {
    if (!availability.availability.length) return 0;

    const isDateIncluded = createDateInclusionChecker(customSchedule, availability);

    const availableSecondsList = availability.availability
        .filter((a) => isDateIncluded(a.date))
        .map((a) => a.total_seconds);

    const availableSeconds = availableSecondsList.length > 0 ? Math.max(...availableSecondsList) : 0;

    return isFinite(availableSeconds) ? availableSeconds : 0;
}

/**
 * Creates a function to check whether a given date belongs to the included days or dates
 * according to the custom schedule.
 *
 * @param customSchedule - The custom schedule with specific days or dates.
 * @param availability - The availability to infer the date range.
 * @returns A function that returns true if a date should be included.
 */
export function createDateInclusionChecker(
    customSchedule?: Partial<ArtSchedule>[],
    availability?: UnitFaceAvailability
): (date: string) => boolean {
    if (
        !customSchedule ||
        customSchedule.length === 0 ||
        customSchedule.every((s) => !s.days && !s.dates) ||
        !availability
    ) {
        return (value) => isAfter(new Date(value + DateFormat.END_HOUR), startOfDay(new Date()));
    }

    const ranges: DateRange<Date> = {
        start: new Date(availability.availability[0].date + DateFormat.START_HOUR),
        end: new Date(availability.availability[availability.availability.length - 1].date + DateFormat.END_HOUR),
    };
    const weekdays = getWeekDays();
    const datesPerWeekday = getDatesFromWeekdays(ranges.start, ranges.end, weekdays);

    return (dateString: string): boolean => {
        const date = new Date(dateString + DateFormat.START_HOUR);
        const { days, dates } = flattenDatesAndDays(customSchedule);

        if (
            days.length > 0 &&
            days.some((day) => {
                const dates = datesPerWeekday[stringToWeekDayAbbr(day)!];
                return dates?.some((d) => isEqual(startOfDay(d), date));
            })
        ) {
            return true;
        }
        if (dates.length > 0 && dates.some((d) => isEqual(new Date(d + DateFormat.START_HOUR), date))) {
            return true;
        }

        if (isAfter(new Date(dateString + DateFormat.START_HOUR), new Date())) {
            return true;
        }

        return false;
    };
}

export function fixSaleValue(value: number | string, saleType: FaceSaleType): number {
    if (typeof value === 'string') value = Number(value);
    if (isNaN(value)) return 0;
    if (saleType === FaceSaleType.SCREEN_PERCENTAGE || saleType === FaceSaleType.SLOT) {
        return Numbers.toFixed(value, 2);
    }
    return Numbers.toFixed(value);
}

export function computeDuration(type?: FileTypes, duration?: number, defaultDuration?: number): number {
    if (!type || !duration) return defaultDuration ?? 10;

    if (type === FileTypes.video || type === FileTypes.sequence || type === FileTypes.carousel) {
        return duration || defaultDuration || 10;
    }

    return defaultDuration || 10;
}
