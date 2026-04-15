import { Advertiser } from '@modules/admin/apps/pop/tracking/campaigns-request/campaign-request.model';

export interface CampaignInstruction {
    id: number;
    name?: string;
    start_date?: string;
    finish_date?: string;
    advertiser?: Advertiser;
    instructions?: InstructionWithStatus[];
}

export interface InstructionWithStatus {
    id: number;
    name: string;
    status: 'pending' | 'finalized';
    total: number;
}
