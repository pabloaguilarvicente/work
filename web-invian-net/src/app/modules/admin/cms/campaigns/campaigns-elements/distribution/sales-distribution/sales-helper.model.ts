import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CustomDurationChange } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { get, isUndefined, mean, sum } from 'lodash';

export interface GetArtDurationsOptions {
    // If true, the function will return the inverse of the duration. Useful for harmonic calculations
    inverse?: boolean;
    // The key to get the values of the art
    artKey: 'art' | 'art_temporary';
    // @deprecated Used to get the custom durations
    customDurations?: Partial<Record<string, number | null>>;
    // Used to get the custom durations
    customDurationPerArt?: CustomDurationChange;
    // Fallback duration. It's the art minimum duration of the face
    fallbackDuration?: number;
    // If true, the function will not read the children of the art
    notReadChildren?: boolean;
}
/**
 * Compute the art durations of the face
 * @param arts : SDFaceArtDates[] - The arts assigned to the face
 * @param inverse : boolean - If true, the function will return the inverse of the duration
 * @returns
 * The durations of the arts
 */
export function getArtDurations(arts: SDFaceArtDates[], options: GetArtDurationsOptions): number[] {
    return arts.map((art) => {
        return getArtDuration(art, options);
    });
}

export function getArtDuration(art: SDFaceArtDates, options: GetArtDurationsOptions): number {
    const type = get(art, options.artKey)?.type;
    if (type === FileTypes.sequence && !options.notReadChildren) {
        const duration = sum(
            (art.date.children ?? []).map((child) =>
                getArtDuration(
                    {
                        ...art,
                        [options.artKey]: get(child, options.artKey),
                    },
                    {
                        ...options,
                        fallbackDuration: art.duration || options.fallbackDuration,
                    }
                )
            )
        );
        return options.inverse ? 1 / duration : duration;
    }
    if (type === FileTypes.carousel && !options.notReadChildren) {
        const duration = Math.trunc(
            mean(
                (art.date.children ?? []).map((child) =>
                    getArtDuration(
                        {
                            ...art,
                            [options.artKey]: get(child, options.artKey),
                        },
                        {
                            ...options,
                            fallbackDuration: art.duration || options.fallbackDuration,
                        }
                    )
                )
            )
        );
        return options.inverse ? 1 / duration : duration;
    }

    if (type === FileTypes.video) {
        const artDate = get(art, options.artKey) as ArtDates | undefined;

        if (isUndefined(artDate)) return 0;
        return options.inverse ? 1 / artDate.duration : artDate.duration;
    }

    if (options.customDurationPerArt) {
        const key = options.artKey === 'art' ? 'campaign' : 'opportunity';
        const index = get(art, key)?.face.id;
        if (!index) return options.fallbackDuration || 0;
        const customDuration = options.customDurationPerArt[index]?.[art.date.id]?.current;
        if (customDuration) {
            return options.inverse ? 1 / customDuration : customDuration;
        }
    }

    if (art.duration) {
        return options.inverse ? 1 / art.duration : art.duration;
    }

    return options.inverse ? 1 / (options.fallbackDuration || 0) : options.fallbackDuration || 0;
}
