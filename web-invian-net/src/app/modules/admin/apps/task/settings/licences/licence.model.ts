import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

export interface TaskLicence {
    id: number;
    enabled: boolean;
    visible: boolean;
    unit: IUnit;
    face: IFace;
    city: City;
    created_at: string;
    updated_at: string;
    loading?: boolean;
    selected?: boolean;
}

export interface TaskLicenceRequest {
    units_id?: number;
    units_faces_id?: number;
}
