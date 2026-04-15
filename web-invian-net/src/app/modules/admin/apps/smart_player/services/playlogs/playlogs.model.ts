import { City } from '@modules/admin/settings/general/cities/cities.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';

export interface Playlog {
    date_at: string;
    hour: number;
    total: number;
    art: Art;
    unit: Unit;
    face: Face;
    campaign: Campaign;
    responsable: Responsable;
    advertiser: Advertiser;
}

export interface Art {
    id: number;
    origin: string;
    name: string;
    media_id: string;
    path: string;
    type: string;
    size: string;
    duration: string;
}

interface Unit {
    id: number;
    name: string;
    type_element: string;
    address: string;
    coordinates: string;
    type: Pick<UnitType, 'id' | 'name'>;
    city: Pick<City, 'id' | 'name'>;
}

interface Face {
    id: number;
    image_url: string | null;
    type_element: string;
    rating: string;
    description: string | null;
    type: Pick<FaceType, 'id' | 'name'>;
}

interface Campaign {
    id: number;
    name: string;
    description: string | null;
    contract_code: string | null;
    start_date: string;
    finish_date: string;
    amount: number | null;
    status: string;
    operation: Operation;
}

interface Operation {
    id: number;
    name: string;
    description: string | null;
}

interface Responsable {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string | null;
    email: string;
}

interface Advertiser {
    id: number;
    name: string;
    business_name: string;
    is_agency: boolean;
}
