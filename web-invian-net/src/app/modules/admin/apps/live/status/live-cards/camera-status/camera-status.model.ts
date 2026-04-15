import { Unit } from '@modules/admin/settings/inventory/units/unit.model';

export interface CameraStatus {
    id?: number;
    latest_camera_revision?: CameraRevision;
    unit?: Unit;
    status?: 'error' | 'ok' | 'warning';
    date_at?: string;
}

export interface CameraRevision {
    updated_at: string;
    status: 'error' | 'ok';
}
