import { City } from '@modules/admin/settings/general/cities/cities.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';

export interface FacePlaylog {
    total: number;
    unit: Unit;
    face: Face;
}

interface Face {
    id: number;
    image_url: string | null;
    type_element: string;
    rating: string;
    description: string | null;
    type: Pick<FaceType, 'id' | 'name'>;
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
