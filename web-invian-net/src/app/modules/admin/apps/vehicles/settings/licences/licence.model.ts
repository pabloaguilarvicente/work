export interface VehicleLicence {
    id: number;
    visible: boolean;
    enabled: boolean;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface VehicleLicenceRequest {
    units_id: number;
}
