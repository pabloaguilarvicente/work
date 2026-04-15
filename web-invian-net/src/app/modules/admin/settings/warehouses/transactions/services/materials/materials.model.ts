import { Material } from '@modules/admin/settings/general/materials/materials.model';
import { Transaction } from '@modules/admin/settings/warehouses/transactions/services/transactions.model';
import { Warehouse } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';

export interface TransactionMaterial {
    id: number;
    total: number;
    image_url: string | null;
    transaction: Pick<Transaction, 'id' | 'transactions_type' | 'code'>;
    warehouse: Pick<Warehouse, 'id' | 'name' | 'description' | 'code' | 'city'>;
    material: Pick<Material, 'id' | 'name' | 'description'>;
    description: string | null;
}

export interface TransactionMaterialRequest {
    transactions_id?: number;
    materials_id?: number;
    description?: string | null;
}
