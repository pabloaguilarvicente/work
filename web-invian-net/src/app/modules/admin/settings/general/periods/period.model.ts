import { PeriodType } from '@modules/admin/settings/general/period-types/period-types.model';
import { Client } from '@modules/pages/organization/organization.models';

export interface Period {
    id: number;
    name: string;
    start_date: string;
    finish_date: string;
    enabled: boolean;
    segments: number;
    type: PeriodType;
    client?: Partial<Client>;
    created_at?: string;
    updated_at?: string;
}

export interface CreatePeriodInput {
    types_periods_id: number;
    name: string;
    start_date: string;
    finish_date: string;
    clients_id: number;
    segments: Partial<Segment>[];
}

export interface Segment {
    id: number;
    name: string;
    start_date: string;
    finish_date: string;
    enabled: boolean;
    period: Period;
    created_at: string;
    updated_at: string;
}
