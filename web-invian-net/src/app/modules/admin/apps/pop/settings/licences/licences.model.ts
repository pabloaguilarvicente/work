import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

interface Options {
    max_files_per_day: number;
}

export interface UnassignFace {
    unit: {
        name: string;
    };
    city: {
        name: string;
    };
    type_unit: {
        name: string;
    };
    type_face: {
        name: string;
    };
    id: number;
    type_element: string;
}

export interface PopLicence {
    id: number;
    manual: boolean;
    enabled: boolean;
    visible: boolean;
    capture_type?: CaptureType;
    capture_type_details?: CaptureTypeDetails[];
    latest_file: LatestCheck;
    status?: boolean;
    options: Options;
    schedule: Schedule;
    unit: IUnit;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface LatestCheck {
    id: number;
    art: number;
    path: string;
    size: number;
    type: 'image' | 'video';
    duration: number;
    captured_at: string;
    captured_by: number;
    in_schedule: boolean;
}

export interface PopLicenceRequest extends Settings {
    units_faces_id: number;
}

export type CaptureType = 'interval' | 'cms';

export type CaptureTypeDetailType = 'image' | 'video';

export interface CaptureTypeDetails {
    type?: CaptureTypeDetailType;
    captures?: number;
}

export interface Settings {
    manual?: boolean;
    schedules_id?: number;
    capture_type?: CaptureType;
    capture_type_details?: CaptureTypeDetails[];
    options?: {
        target_availability: number;
        target_confiability: number;
    };
}
