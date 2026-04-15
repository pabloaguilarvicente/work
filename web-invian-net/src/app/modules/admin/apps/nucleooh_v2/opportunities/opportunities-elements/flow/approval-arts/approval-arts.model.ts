import { OpportunityArt } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';

export interface ApprovalArt {
    id: number;
    status: 'approved' | 'rejected' | 'pending';
    opportunity_flow: OpportunityFlow;
    opportunity_art: OpportunityArt;
    created_at: string;
    updated_at: string;
    observation?: string;
}
