/* eslint-disable @typescript-eslint/no-explicit-any */
import { Unit, UnitDeviceDetails } from '@modules/admin/settings/inventory/units/unit.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Device } from '@shared/models/camera.model';

export interface HealthLicence {
    id: number;
    options: string;
    enabled: boolean;
    visible: boolean;
    last_connection_at?: any;
    client: Client;
    device: Device;
    details: UnitDeviceDetails;
    unit: Unit;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface HealthLicenceRequest {
    devices_id: number;
}

export interface Settings {
    target_limit_cpu_perc: number;
    target_limit_disk_perc: number;
    target_limit_ram_perc: number;
    target_limit_temp_perc: number;
}
