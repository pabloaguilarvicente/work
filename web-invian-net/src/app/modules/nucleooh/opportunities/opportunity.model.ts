import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Operation } from '@modules/admin/cms/arts/arts.model';
import { VSPDetails } from '@modules/admin/cms/campaigns/campaigns.models';
import { Client } from '@modules/pages/organization/organization.models';
import { Person } from '@shared/models/profile.models';

export interface Opportunity {
    id: number;
    campaigns_id_ref: number;
    status: string;
    name: string;
    sale_type: string;
    amount: number;
    description: string;
    observation: string;
    start_date: string;
    finish_date: string;
    expired_at: string | null;
    type: Pick<OpportunityType, 'id' | 'name' | 'description' | 'color' | 'options'>;
    total: VSPDetails;
    advertiser: Advertiser;
    client: Client;
    generated: Person;
    verified: Person;
    converted: Person;
    created_at: string;
    updated_at: string;
    notify_new_request?: boolean;
    contract_code: string;
    operation: Operation;
    responsable: Person;
}

export interface OpportunityCreate {
    clients_id: number;
    opportunity_types_id: number;
    name: string;
    amount: number;
    description: string;
    start_date: string;
    finish_date: string;
    expired_at: string | null;
    notify_new_opportunity?: boolean;
}

export interface OpportunitySettings {
    mode: 'create' | 'update';
    editable: {
        basicInformation: boolean;
        faces: boolean;
        arts: boolean;
        distribution: boolean;
        reports: boolean;
    };
    fullfilled: {
        faces: number | null;
        arts: number | null;
        distribution: boolean;
        reports: number | null;
        notifications: number | null;
    };
}
