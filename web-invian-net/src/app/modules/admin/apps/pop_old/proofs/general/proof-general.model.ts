import { INFORMATION_TYPES, Instruction } from '@modules/admin/apps/pop/files/files.model';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

export interface PopV1Filters {
    [POP_V1_FILTERS_NAMES.template]: number;
    [POP_V1_FILTERS_NAMES.information_type]: keyof typeof INFORMATION_TYPES;
    [POP_V1_FILTERS_NAMES.start]: string;
    [POP_V1_FILTERS_NAMES.end]: string;
    [POP_V1_FILTERS_NAMES.advertiser]?: number;
    [POP_V1_FILTERS_NAMES.campaign]?: number;
    [POP_V1_FILTERS_NAMES.arts]?: number[];
    [POP_V1_FILTERS_NAMES.users]?: number[];
}

export enum POP_V1_FILTERS_NAMES {
    template = 'template',
    information_type = 'information_type',
    start = 'start',
    end = 'end',
    range = 'range',
    advertiser = 'advertiser',
    campaign = 'campaign',
    arts = 'arts',
    users = 'users',
    cities = 'cities',
}

export interface PopV1Licence {
    unique?: string;
    proofs: PopV1CustomProof[];
    unit: IUnit;
    city: City;
    files?: any;
}

export interface PopV1CustomProof {
    id: number;
    units_faces_id: number;
    image_url: string;
    instruction: Instruction;
    art: Art;
    captured_at: string;
}

export interface PopV1Proof {
    id: number;
    licences_id: number;
    path: string;
    coordinates: number[];
    instruction: Instruction;
    unit: IUnit;
    city: City;
    art?: Art;
    started_at: string;
    captured_at: string;
    created_at: string;
    selected?: boolean;
}
