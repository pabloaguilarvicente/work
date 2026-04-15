import { Activity, Materials } from '@modules/admin/apps/task/settings/general/general.model';
import { Operation } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Service } from '@modules/pages/organization/organization.models';
import { Person } from '@shared/models/profile.models';

export interface CampaignServiceStatusCount {
    status: string;
    total: number;
}

export interface TaskCampaignRequest {
    id: number;
    type: string;
    configuration?: CampaignRequestConfiguration;
    status?: string;
    summary?: Summary;
    description?: string;
    start_at?: string;
    service?: Service;
    campaign: Campaign;
    operation?: Operation;
    generated?: Person;
    started?: Person;
    cancelled?: Person;
    finalized?: Person;
}

interface CampaignRequestConfiguration {
    activities: Activity[];
    materials: Materials[];
}

interface Summary {
    break: number;
    total: number;
    pending: number;
    cancelled: number;
    finalized: number;
    in_process: number;
}
