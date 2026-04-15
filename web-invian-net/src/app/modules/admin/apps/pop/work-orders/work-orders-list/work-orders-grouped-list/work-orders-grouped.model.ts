import { City } from '@modules/admin/settings/general/cities/cities.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';

export interface WorkOrdersGrouped {
    id: number;
    work_orders: number;
    enabled: boolean;
    visible: boolean;
    unit: Unit;
}

interface Unit {
    id: number;
    name: string;
    address: string;
    coordinates: number[];
    type_element: TypeElement;
    face: Face;
    type: Pick<UnitType, 'id' | 'name'>;
    city: Pick<City, 'id' | 'name'>;
}

interface Face {
    id: number;
    image_url: null | string;
    type: Pick<FaceType, 'id' | 'name'>;
}

enum TypeElement {
    Digital = 'digital',
    Mixed = 'mixed',
    Static = 'static',
}
