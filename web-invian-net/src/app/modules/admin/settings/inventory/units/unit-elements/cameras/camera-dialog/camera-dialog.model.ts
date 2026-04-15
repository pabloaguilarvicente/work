/* eslint-disable @typescript-eslint/no-explicit-any */

export interface CameraDialogData {
    id?: number;
}

export interface DeviceCamera {
    id: number;
    type: string;
    ip: string | null;
    port: number | null;
    user: string | null;
    password: string | null;
    frames: number | null;
    resolution: number[];
    rtsp_url: string | null;
    stream_url: string | null;
    input_source: string | null;
    options: any;
    observation: string | null;
    enabled: boolean;
    camera: Camera;
    device: Device;
    unit: Unit;
    created_at: string;
    updated_at: string;
}

interface Camera {
    id: number;
    model: string;
    resolution: number[];
    brand: Brand;
}

interface Brand {
    id: number;
    name: string;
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
    type_element: string;
    address: string;
    coordinates: number[];
    type_unit: TypeUnit;
}

interface TypeUnit {
    id: number;
    name: string;
}
