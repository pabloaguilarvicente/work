import { Transaction } from '@modules/admin/settings/warehouses/transactions/services/transactions.model';
import { Warehouse } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';

export interface TransactionCampaign {
    id: number;
    origin: string;
    campaign: Campaign;
    transaction: TransactionModel;
    warehouse: Pick<Warehouse, 'id' | 'name' | 'description' | 'code' | 'city'>;
}

export interface TransactionCampaignRequest {
    campaigns_id: number;
    origin: string;
    transactions_id: number;
}

interface Campaign {
    id: number;
    name: string;
    description: string | null;
    contract_code: string | null;
    start_date: string;
    finish_date: string;
    origin: string;
}

interface TransactionModel extends Pick<Transaction, 'id' | 'transactions_type' | 'status' | 'code'> {
    total_materials: number;
}
