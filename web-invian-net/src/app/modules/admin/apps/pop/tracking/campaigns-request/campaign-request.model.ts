export interface CampaignRequest {
    id: number;
    type: string;
    configuration: Configuration;
    status: string;
    summary: Summary;
    detailed_summary: DetailedSummary;
    description: string | null;
    start_at: string;
    service: Service;
    campaign: Campaign;
    operation: Operation;
    generated: Generated;
    started: Generated | null;
    cancelled: Generated | null;
    finalized: Generated | null;
    created_at: string;
}

export interface Campaign {
    id: number;
    name: string;
    description: string | null;
    total_faces: number;
    contract_code: string | null;
    start_date: string;
    finish_date: string;
    amount: string | null;
    advertiser: Advertiser;
    responsable: Generated | null;
}

export interface Advertiser {
    id: number;
    name: string;
    business_name: string;
    is_agency: boolean;
}

export interface Generated {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    at?: string;
}

export interface Configuration {
    type?: string;
    start_date?: string;
    start_type?: string;
    campaigns_id?: number;
    generated_at?: string;
    instructions?: Instruction[];
    campaigns_faces?: number[];
    routes?: Route[];
    sort?: string;
    length?: number;
    routes_id?: number;
    arts_id?: number;
    instructions_id?: number | null;
}

export interface Instruction {
    id: number;
    is_required: boolean;
}

export interface Route {
    id: number;
    sort: string;
    length: number;
}

export interface DetailedSummary {
    total?: number;
    pending?: number;
    cancelled?: number;
    finalized?: number;
}

export interface Operation {
    id: number;
    name: string;
    description: string | null;
}

export interface Service {
    id: number;
    name: string;
    abbr: string;
    type: string;
    description: string | null;
    enabled: boolean;
}

export interface Summary {
    break?: number;
    total?: number;
    pending?: number;
    cancelled?: number;
    finalized?: number;
    in_process?: number;
}
