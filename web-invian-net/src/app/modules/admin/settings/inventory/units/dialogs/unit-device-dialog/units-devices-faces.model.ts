/* eslint-disable @typescript-eslint/no-explicit-any */
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { ScheduleType } from '@modules/admin/settings/general/schedules/schedules.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';

export interface FaceDevice {
    id: number;
    status: string;
    enabled: boolean;
    options: any;
    with_camera: boolean;
    device: Pick<UnitDevice, 'id' | 'name' | 'status' | 'internet_connection_type'>;
    service: ServiceApp | null;
    face: Face;
    unit: Unit;
    schedule: Schedule;
    city: Pick<City, 'id' | 'name'>;
    created_at: string;
    updated_at: string | null;
}

export type ServiceApp = Record<string, boolean>;

interface Face {
    id: number;
    image_url: string | null;
    type_element: 'static' | 'digital' | 'mixed';
    enabled: boolean;
    type_face: Pick<FaceType, 'id' | 'name'>;
}

interface Unit {
    id: number;
    name: string;
    description: string | null;
    address: string | null;
    coordinates: number[];
    type_element: string;
    enabled: boolean;
    type_unit: Pick<UnitType, 'id' | 'name'>;
}

interface Schedule {
    id: number;
    name: string;
    type: ScheduleType;
    week_init_day: string;
    enabled: boolean;
    visible: boolean;
}
