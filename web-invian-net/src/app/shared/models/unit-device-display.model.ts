import { LicenceDevice } from '@modules/admin/apps/smart_player/settings/licences/licences.model';

export interface UnitDeviceDisplay extends Display {
    id: number;
    device: Device;
    unit: Unit;
    created_at: string;
    updated_at: string;
}

export interface Display {
    id: number;
    index: number;
    width: number;
    height: number;
    top: number;
    left: number;
    bottom: number;
    right: number;
    created_at: string;
    updated_at: string;
}

interface Device {
    id: number;
    name: string;
    status: string;
    current_version: string;
    internet_connection_type: string;
}

interface Unit {
    id: number;
    name: string;
    description: string | null;
    address: string;
    coordinates: number[];
    type_element: string;
    type: UnitType;
}

interface UnitType {
    id: number;
    name: string;
}

export class UnitDeviceDisplayToLicence {
    id: number;
    index: number;
    width: number;
    height: number;
    top: number;
    left: number;
    bottom: number;
    right: number;
    device: Device;
    unit: Unit;
    created_at: string;
    updated_at: string;

    constructor(unit: Unit, device: LicenceDevice, display: Display) {
        this.id = display.id;
        this.index = display.index;
        this.width = display.width;
        this.height = display.height;
        this.top = display.top;
        this.left = display.left;
        this.bottom = display.bottom;
        this.right = display.right;
        this.device = {
            id: device.id,
            name: device.name,
            status: device.status,
            current_version: '',
            internet_connection_type: '',
        };
        this.unit = unit;
        this.created_at = '';
        this.updated_at = '';
    }
}
