/* eslint-disable @typescript-eslint/no-explicit-any */
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { FaceDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices-faces.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

interface Options {
    target_availability: number;
    target_confiability: number;
}

export interface Configuration {
    id: number;
    name: string;
    time_between_alarms: number;
    alarm_percentage: number;
    alarm_time: number;
    alarm_sensitivity: number;
    restart?: any;
    enabled: boolean;
}

interface Route {
    id: number;
    position: number;
    name: string;
}

export interface ScreenLicence {
    id: number;
    options: Options;
    enabled: boolean;
    latest?: any;
    configuration: Configuration;
    unit_device_face: FaceDevice;
    unit: IUnit;
    route: Route;
    schedule: Schedule;
    city: City;
    visible: boolean;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface ScreenLicenceRequest extends Settings {
    devices_faces_id: number;
}

export interface Settings {
    configurations_id?: number;
    options: {
        target_availability: number;
        target_confiability: number;
    };
}
