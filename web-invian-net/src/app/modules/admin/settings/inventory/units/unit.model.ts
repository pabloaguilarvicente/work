/* eslint-disable @typescript-eslint/no-explicit-any */
import { Ubication } from '@invian/components/google-map/google-map.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { IFace, ServiceApp } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Country } from '@shared/models/country.models';

export interface Unit {
    id: number;
    name?: string;
    description?: string | null;
    created_at?: string;
    created_by?: number;
    updated_at?: string;
    updated_by?: number;
    address?: string;
    coordinates?: number[] | string | Coordinates;
    enabled?: boolean;
    type_element?: UnitElementType;
    location?: string;
    type_unit?: UnitType;
    timezone?: Timezone;
    state?: State;
    city?: Omit<City, 'state' | 'country' | 'timezone'>;
    routes?: UnitRoute[];
    country?: Country;
}

export const parseCoordinatesToObject = (coordinates?: number[] | string | Coordinates): Coordinates => {
    if (!coordinates) {
        return { lat: 0, lng: 0 };
    }

    if (Array.isArray(coordinates)) {
        return { lat: coordinates[0], lng: coordinates[1] };
    }
    if (typeof coordinates === 'string') {
        const [lat, lng] = coordinates.split(',').map((coord) => parseFloat(coord));
        return { lat, lng };
    }
    return coordinates;
};

export interface UnitRequest {
    name: string;
    description: string;
    cities_id: number;
    address: string;
    type_element: UnitElementType;
    types_units_id: number;
    location: Ubication;
    schedules_id: number;
    coordinates?: number[];
}

export interface IUnit extends Omit<Unit, 'type_unit'> {
    type: Omit<UnitType, 'description'>;
    face: IFace;
    city: Omit<City, 'state' | 'country' | 'timezone'>;
}

export interface UnitDevice {
    id?: number;
    name?: string;
    serial?: string;
    status?: string;
    reinstall?: boolean;
    upgradeable?: boolean;
    current_version?: string;
    enabled?: boolean;
    service?: ServiceApp;
    details?: UnitDeviceDetails;
    unit?: Unit;
    city?: City;
    timezone?: Timezone;
    client?: Client;
    schedule?: Schedule;
    last_installed_at?: string;
    created_at?: string;
    updated?: string;
    loading?: boolean;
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
    disks: Record<string, number>;
    temperatures: any[];
}

export interface UnitRoute {
    id?: number;
    position?: number;
    name?: string;
    description?: string;
}

export interface Coordinates {
    lat: number;
    lng: number;
}

export interface Timezone {
    id: number;
    name: string;
    abbr: string;
    offset: string;
    description: string;
    country?: Country;
    created_at?: string;
    updated_at?: string;
}

export interface StepData {
    value: boolean;
    goToStep: number;
}

export interface GoBackButtonData {
    link: string;
    label: string;
    fragment?: string;
}

export interface FullFilled {
    unitCreated?: Unit;
    start?: boolean;
    finish?: boolean;
}

export type UnitElementType = 'static' | 'digital' | 'mixed';
