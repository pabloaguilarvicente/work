import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';

export interface AffectedFaceSolution {
    opportunities_units_faces_id: number;
    replacement_rules?: AffectedFaceReplacementRule[];
}

export enum AffectedFaceReplacementRule {
    FACE_TYPE = 'face_type',
    UNIT_TYPE = 'unit_type',
    CITY = 'city',
    ASPECT_RATIO = 'aspect_ratio',
    AREA = 'area',
}

export interface AffectedFaceManualSolution {
    opportunities_units_faces_id: number;
    units_faces_id: number;
}

export interface AffectedFacesSolverData {
    affected_faces: AffectedFace[];
    opportunity: Opportunity;
    affected_faces_ids: number[];
}

export interface AffectedFace {
    id: number;
    status: string;
    is_digital: boolean;
    opportunity: Opportunity;
    face: Face;
    unit: Unit;
    replaced_face: number;
    replaced_unit: number;
    advertiser: Advertiser;
    created_at: string;
    updated_at: string;
}

export interface NotificationSolution {
    totalFacesIds: number[];
    fixedFacesIds: number[];
    totallyFixed: boolean;
}
