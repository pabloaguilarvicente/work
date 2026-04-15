/* eslint-disable @typescript-eslint/no-explicit-any */
import { HealthLicence } from '@modules/admin/apps/health/settings/licences/licence.models';

export interface ILicence extends HealthLicence {
    last_beat: string;
    on: boolean;
    dates: {
        last_beat: string;
    };
}
export interface Device {
    id?: number;
    cpu: number;
    disk: {
        C: number;
    };
    ram: number;
    temp: any;
    ud_id?: number;
    ts?: any;
    timestamp?: any;
    current_timestamp?: string;
}
export interface LicenceApplications {
    id: number;
    type: string;
    start: string;
    end: string;
    application: Application;
}

export interface Application {
    created_at: string;
    exe_name: string;
    exe_path: string;
    id: number;
    name: string;
    updated_at: string;
}

export interface Command {
    command: string;
    created_at: string;
    description: string;
    enabled: boolean;
    id: number;
    name: string;
    response_type: string;
    updated_at: string;
}
