import { PersonBy } from '@shared/models/profile.models';

export interface WorkOrderCampaign {
    id: number;

    work_order: WorkOrder;
    campaign: Campaign;

    created_at: string;
}

interface WorkOrder {
    id: number;

    status: string;
    start_date: string;

    pop_id: number;
    licences_id: number;

    generated: PersonBy;
    finalized: PersonBy | null;
    cancelled: PersonBy | null;

    created_at: string;
}

interface Campaign {
    id: number;
    name: string;
    description: string | null;
    contract_code: string | null;
    sale_type: string;
    amount: number;
    start_date: string;
    finish_date: string;
    origin: string;
    advertiser: Advertiser;
}

interface Advertiser {
    id: number;
    name: string;
    business_name: string;
}
