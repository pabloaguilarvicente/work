import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Integration } from '@shared/services/integrations/integrations.model';

export interface CampaignIntegration {
    id: number;
    campaign: Pick<Campaign, 'id' | 'name' | 'start_date' | 'finish_date' | 'advertiser'>;
    integration: Integration;
    reference_id: string;
    configurations: CampaignIntegrationConfigurationType;
}

export interface CampaignIntegrationDTO {
    campaigns_id: number;
    integrations_id: number;
    reference_id: string;
    configurations: CampaignIntegrationConfigurationType;
}

type CampaignIntegrationConfigurationType = null;
