import { City } from '@modules/admin/settings/general/cities/cities.model';
import { RouteFace } from '@modules/admin/settings/general/routes/routes.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

export interface BoardLicence {
    id: number;
    enabled: boolean;
    visible: boolean;
    availability: boolean;
    unit: IUnit;
    face: Face;
    type_face: FaceType;
    city: City;
    type_measure: Measure;
    type_unit: UnitType;
    route: RouteFace;
    created_at: string;
    updated_at: string;
}

export interface BoardLicenceCreate {
    units_faces_id: number;
    enabled: boolean;
    visible: boolean;
}
