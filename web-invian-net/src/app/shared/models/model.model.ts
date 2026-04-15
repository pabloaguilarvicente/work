export interface DeviceModel {
    id: number;
    model: string;
    resolution: number[];
    brand?: DeviceBrand;
    created_at?: string;
    updated_at?: string;
}

export interface DeviceBrand {
    id: number;
    name: string;
    created_at?: string;
    updated_at?: string;
    description: string;
}
