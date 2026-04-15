import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { Person } from '@shared/models/profile.models';

export interface RequestByTimeRange {
    date: number;
    end_date: string;
    start_date: string;
    total: number;
}

export interface RequestByCreator extends Person {
    total: number;
}

export interface RequestByStatus {
    total: number;
    status: ProcessStatus;
}

export interface RequestByType {
    total: number;
    type: RequestType;
}

export interface RequestByClosure {
    id: number;
    total: number;
    name: string;
}

export interface RequestByCampaignConverted {
    total: number;
    converted: number;
    not_converted: number;
}
