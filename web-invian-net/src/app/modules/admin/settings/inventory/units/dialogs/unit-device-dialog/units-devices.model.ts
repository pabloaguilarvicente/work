import { City, Timezone } from '@modules/admin/settings/general/cities/cities.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Client } from '@modules/pages/organization/organization.models';

export interface UnitDevice {
    id: number;
    name: string;
    serial: string;
    status: string;
    reinstall: boolean;
    upgradeable: boolean;
    current_version: string;
    enabled: boolean;
    internet_connection_type: string;
    version_updated_at: string | null;
    details: UnitDeviceDetails;
    unit: Unit;
    city: Pick<City, 'id' | 'name'>;
    timezone: Pick<Timezone, 'id' | 'name' | 'abbr' | 'offset'>;
    client: Pick<Client, 'id' | 'name' | 'business_name'>;
    schedule: Pick<Schedule, 'id' | 'name' | 'description' | 'week_init_day' | 'visible'>;
    last_installed_at: string | null;
    created_at: string;
    updated_at: string | null;
}

export interface UnitDeviceDetails {
    id: number;
    hostname: string;
    operation_system: string;
    processor: string;
    antivirus: string;
    monitors_number: number;
    cpu: number;
    ram: number;
    hdd_os: string;
    disks: Disks;
}

export type Disks = Record<string, number>;

export interface Unit {
    id: number;
    name: string;
    type_element: string;
    address: string;
    coordinates: number[];
    enabled: boolean;
    type: Pick<UnitType, 'id' | 'name'>;
}
