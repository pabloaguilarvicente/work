import { Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';

export interface OpportunityTypesFlow {
    id: number;
    position: number;
    opportunity_type: OpportunityType;
    flow: Flows;
    client: Client;
    created_at: string;
    updated_at: string;
    dependencies: number[];
}

export interface OpportunityTypesFlowRequest {
    opportunity_types_id?: number;
    flows_id?: number;
    position?: number;
    dependencies?: number[];
}

interface OpportunityType {
    id: number;
    name: string;
    description: string | null;
}

interface Client {
    id: number;
    name: string;
    business_name: string;
    logo_url: string;
    icon_url: string;
}
