/* eslint-disable @typescript-eslint/no-explicit-any */
import { IUnit, Unit } from '@modules/admin/settings/inventory/units/unit.model';

export interface UnitCamera {
    id: number;
    type: string;
    ip: string;
    port: number;
    user: string;
    password: string;
    frames: number;
    resolution: number[];
    rtsp_url: string;
    stream_url: string;
    input_source?: any;
    options?: any[];
    observation?: string;
    enabled: boolean;
    camera: CameraDetail;
    device?: Device;
    unit?: Unit;
    created_at?: string;
    updated_at?: string;
}

export interface FaceCamera {
    cameraFaceId?: number;
    camera: Camera;
    device: Device;
    unit: IUnit;
    enable: boolean;
    created_at: string;
    updated_at: string;
    id: number;
}

export interface Camera {
    id: number;
    brand: CameraBrand;
    detail: CameraDetail;
    ip: string;
}

export interface CameraDetail {
    id: number;
    model: string;
    resolution: number[];
    brand: CameraBrand;
}

export interface CameraBrand {
    id: number;
    name: string;
}

export interface Device {
    id: number;
    name: string;
    status: string;
    current_version: string;
    reinstall: boolean;
    enabled: boolean;
}
