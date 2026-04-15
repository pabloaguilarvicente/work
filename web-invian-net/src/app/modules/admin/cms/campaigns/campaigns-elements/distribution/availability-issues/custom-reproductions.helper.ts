import {
    CustomReproductionPayload,
    CustomReproductions,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions.model';

export function computeCustomReproductions(
    incompatibilities: Record<string, number>
): Omit<CustomReproductionPayload, 'campaigns_faces_arts_id'>[] | undefined {
    const higherThanZero: Omit<CustomReproductions, 'campaigns_faces_arts_id'>[] = [];

    Object.entries(incompatibilities).forEach(([date, value]) => {
        if (value > 0) {
            higherThanZero.push({
                date_at: date,
                sale_value: value,
            });
        }
    });
    return higherThanZero.length > 0 ? higherThanZero : undefined;
}
