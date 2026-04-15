import { Art } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';

export interface ProofBoard {
    image_url: string;
    verified_at: string;
    segments: Segment[];
    face: Face;
    type_face: FaceType;
    unit: Unit;
    city: City;
    type_unit: UnitType;
    art: Art;
    version: ProofVersion;
    campaign: Campaign;
}

export interface ProofVersion {
    id: number;
    art_id: number;
    name: string;
    description: string;
    path: string;
    image_url: string;
}
