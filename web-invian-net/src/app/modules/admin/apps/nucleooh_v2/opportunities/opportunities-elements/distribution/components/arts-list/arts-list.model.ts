import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';

export enum ArtsManagmentErrors {
    ALREADY_ASSIGNED = 'ALREADY_ASSIGNED',
    DURATION_LOWER_THAN_MIN = 'DURATION_LOWER_THAN_MIN',
    STATIC_FACE_LIMIT = 'STATIC_ARTS_LIMIT',
    ART_TYPE_NOT_ACCEPTED = 'STATIC_ARTS_TYPE_INVALID',
    NOT_ASSIGNED = 'NOT_ASSIGNED',
}

export interface ArtListAddition {
    original: SDFaceArtDates[];
    added: SDFaceArtDates[];
}
