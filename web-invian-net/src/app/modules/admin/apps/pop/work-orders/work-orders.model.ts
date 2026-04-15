import { QualityTypes } from '@modules/admin/apps/pop/settings/general/general.model';
import { CaptureType, CaptureTypeDetails } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { PersonBy } from '@shared/models/profile.models';

export interface PopWorkOrder {
    id: number;
    description: string | null;
    status: string;
    start_date: string;
    licence: Licence;
    unit: Unit;
    generated: PersonBy;
    finalized: PersonBy | null;
    cancelled: PersonBy | null;
    created_by: number;
    updated_by: number;
    created_at: string;
    updated_at: string;
}

interface Licence {
    id: number;
    schedules_id: number | null;
    manual: boolean;
    capture_type: CaptureType | null;
    capture_type_details: Required<CaptureTypeDetails>[] | null;
    enabled: boolean;
    visible: boolean;
    options: Options;
}

interface Options {
    max_files_per_day?: number | null;
    quality?: Quality;
}

interface Quality {
    desktop: QualityItem;
}

interface QualityItem {
    image: QualityTypes;
    video: QualityTypes;
}

interface Unit {
    id: number;
    name: string;
    address: string;
    coordinates: string;
    type_element: string;
    type_unit: Omit<UnitType, 'description'>;
    city: Pick<City, 'id' | 'name'>;
    face: Face;
}

interface Face {
    id: number;
    illuminated: boolean;
    image_url: string | null;
    type_element: string;
    description: string | null;
    type: Omit<FaceType, 'description'>;
}

export interface PopWOStatusCount {
    status: string;
    count: number;
}

export interface PopWODeleteBulk {
    ids: number[];
}
