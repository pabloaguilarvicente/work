import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { OperationType } from '@modules/admin/settings/general/operation-types/operation-types.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Currency } from '@shared/models/client-settings.models';

export interface MercadoohCampaign {
    advertiser: Advertiser;
    campaign_id: number;
    client: Client;
    contract_code: string;
    created_at: string;
    description: string;
    total: CampaignTotals;
    finish_date: string;
    id: number;
    name: string;
    operation: OperationType;
    payment: Payment;
    start_date: string;
    status: ProcessStatus;
    updated_at: string;
}

export interface Payment {
    id: number;
    amount: number;
    amount_usd: number;
    transaction_id: string;
    currency: Currency;
}

export interface CampaignTotals {
    arts: number;
    arts_temporary: number;
    licences: number;
}

export interface StepTab<T> {
    direction: 'next' | 'back' | 'stay';
    index: number;
    value: T;
}
