import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Operation } from '@modules/admin/cms/arts/arts.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { CampaignsConfiguration, VSPDetails } from '@modules/admin/cms/campaigns/campaigns.models';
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
    expired_at: string;
    type: Pick<OpportunityType, 'id' | 'name' | 'description' | 'color' | 'options'>;
    total: VSPDetails;
    advertiser: Advertiser;
    client: Client;
    generated: Person;
    verified: Person;
    converted: Person;
    created_at: string;
    updated_at: string;
    notify_new_opportunity?: boolean;
    settings: CampaignsConfiguration;
    operation: Operation;
    contract_code: string;
    responsable: Person;
    updated_by: number;
}

export interface DuplicateOpportunityBody {
    opportunities_id: number;
    type: 'basic_information' | 'basic_information_arts' | 'basic_information_faces' | 'basic_information_distribution';
    start_date: string;
    finish_date: string;
    expired_at?: string;
    notify_new_opportunity: boolean;
}

export interface ConvertOpportunityToCampaignBody {
    opportunities_id: number;
    responsable: number;
    types_operations_id: number;
    contract_code: string;
}

export interface OpportunitySettings {
    mode: 'create' | 'update';
    editable: {
        basicInformation: boolean;
        faces: boolean;
        arts: boolean;
        distribution: boolean;
        reports: boolean;
        notifications: boolean;
    };
    fullfilled: {
        faces: number | null;
        arts: number | null;
        distribution: boolean;
        reports: number | null;
        notifications: number | null;
    };
}

export interface OpportunityFaceSettings {
    face_distribution_type: string;
    grouping_type: string;
    sale_type: FaceSaleType;
    availability_type: AvailabilityType;
}
