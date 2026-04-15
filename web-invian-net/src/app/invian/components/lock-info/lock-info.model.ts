import { Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { setInMapArray } from '@shared/functions/map-process';

export interface LockedFaceData {
    id: number;
    type: string;
    start_date: string;
    finish_date: string;
    is_digital: boolean;
    opportunity: Opportunity;
    advertiser: Advertiser;
    face: IFace;
    unit: IUnit;
    city: Pick<City, 'id' | 'name'>;
    created_at: string;
}

export interface LockFace {
    opportunities_id: number;
    units_faces_id: number;
    all_faces: boolean;
}

export interface FaceLocked {
    face: IFace;
    created_at: string;
    id: number;
    type: 'approval' | 'reservation';
    request?: Request;
    opportunity?: Opportunity;
    unit: IUnit;
    day: string;
}

export interface FaceLockedInput {
    units_faces_id: number;
    requests_id: number;
}

export interface UnlockFace {
    opportunities_id: number;
    blocked_faces_id: number;
}

export const groupFaceLocked = (faces: number[], blockedFaces: LockedFaceData[]): Map<number, LockedFaceData[]> => {
    const unitFacesBlocked = new Map<number, LockedFaceData[]>();

    blockedFaces.forEach((blockedFace) => {
        setInMapArray(unitFacesBlocked, blockedFace.face.id, blockedFace);
    });

    faces.forEach((face) => {
        if (!unitFacesBlocked.has(face)) {
            unitFacesBlocked.set(face, []);
        }
    });

    return unitFacesBlocked;
};
