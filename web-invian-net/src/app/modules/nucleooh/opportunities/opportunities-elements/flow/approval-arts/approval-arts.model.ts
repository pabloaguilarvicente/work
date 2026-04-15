import { OpportunityArt } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunityFlow } from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.model';

export interface ApprovalArt {
    id: number;
    status: 'approved' | 'rejected' | 'pending';
    opportunity_flow: OpportunityFlow;
    opportunity_art: OpportunityArt;
    created_at: string;
    updated_at: string;
    observation?: string;
}
