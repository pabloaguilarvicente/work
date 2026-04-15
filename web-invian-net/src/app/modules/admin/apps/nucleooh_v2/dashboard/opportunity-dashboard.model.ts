import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Person } from '@shared/models/profile.models';

export interface OpportunityByTimeRange {
    period_indentifier: number;
    end_date: string;
    start_date: string;
    total: number;
}

export interface OpportunityByCreator extends Person {
    summary: OpportunityByCreatorSummary;
}

interface OpportunityByCreatorSummary {
    opportunities: number;
    converted: number;
    not_converted?: number;
    total_amount: number;
    total_faces_static: number;
    total_faces_digital: number;
}

export interface OpportunityByStatus {
    total: number;
    status: ProcessStatus;
}

export interface OpportunityByType {
    id: number;
    color: string;
    name: string;
    total: number;
}

export interface OpportunityByClosure {
    id: number;
    total: number;
    name: string;
}

export interface OpportunityByCampaignConverted {
    total: number;
    converted: number;
    not_converted: number;
}

export interface FlowByAverageDuration {
    average_duration: number;
    id: number;
    name: string;
}

export interface FlowByTime {
    average_duration: AverageDuration;
    id: number;
    name: string;
}

export interface AverageDuration {
    total: number;
    observation: number;
}
