import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ChildrenArt, ChildrenTemporaryArt, isChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { ArtListAddition } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.model';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { get } from 'lodash-es';

export const ART_TYPES_WITH_IMMUTABLE_DURATION = [FileTypes.video];
export const ART_TYPES_COMPOUND = [FileTypes.sequence, FileTypes.carousel];

export function getHigherDuration(arts?: SDFaceArtDates[], artKey?: 'art' | 'art_temporary'): number | null {
    if (!arts || arts.length === 0 || !artKey) return null;
    const filtered =
        arts?.filter((art) => {
            const type = get(art, artKey)?.type;
            if (!type) return false;
            return ART_TYPES_WITH_IMMUTABLE_DURATION.includes(type) || childrenAreInmutable(art.date.children);
        }) ?? [];

    if (filtered.length === 0) return null;
    const seconds = filtered.map((art) => get(art, artKey)?.duration ?? 0);
    const max = Math.max(...seconds);
    if (max === 0) return null;
    return max;
}

/**
 * Receives the originals art list and the new ones being added. Calculates wich has to be the new
 * duration for the new arts added and the previous ones.
 * This functions change the duration property of the art objects, ignoring the custom duration
 * @param data : ArtListAddition
 * @param artKey
 * @param minimumDuration
 * @returns
 */
export function parseArtDurations(
    data: ArtListAddition,
    artKey: 'art' | 'art_temporary',
    minimumDuration: number
): ArtListAddition {
    const combined = [...data.original, ...data.added];
    const higherDuration = getHigherDuration(combined, artKey);

    const mapperFunction = (art: SDFaceArtDates) => {
        const artDate = get(art, artKey);

        if (!artDate) {
            return {
                ...art,
                duration: Number(art.duration),
            };
        }
        if (ART_TYPES_WITH_IMMUTABLE_DURATION.includes(artDate.type)) {
            return {
                ...art,
                duration: Number(art.duration || artDate.duration),
            };
        }

        if (ART_TYPES_COMPOUND.includes(artDate.type) && childrenAreInmutable(art.date.children)) {
            return {
                ...art,
                duration: Number(art.duration || artDate.duration),
            };
        }

        if (!higherDuration || minimumDuration >= higherDuration) return { ...art, duration: Number(minimumDuration) };

        return { ...art, duration: Number(higherDuration) };
    };

    const original = data.original.map((art) => {
        return mapperFunction(art);
    });

    const added = data.added.map((art) => {
        return mapperFunction(art);
    });

    return { original, added };
}

export function childrenAreInmutable(arts?: ChildrenArt[] | ChildrenTemporaryArt[]): boolean {
    if (!arts || arts.length === 0) return false;

    return arts.every((art) => {
        if (isChildrenArt(art)) return ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.art.type);

        return ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.art_temporary.type);
    });
}
