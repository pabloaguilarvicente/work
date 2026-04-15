import { Material } from '@modules/admin/settings/general/materials/materials.model';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { Transaction } from '@modules/admin/settings/warehouses/transactions/services/transactions.model';
import { Warehouse } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';

export interface TransactionMaterialDetail {
    id: number;
    total: number;
    transaction: Pick<Transaction, 'id' | 'transactions_type' | 'code' | 'category' | 'user' | 'description'>;
    warehouse: Pick<Warehouse, 'id' | 'name' | 'description' | 'code' | 'city'>;
    material: Pick<Material, 'id' | 'name' | 'description'>;
    transactions_materials_id: number;
    art: Art;
    measure: Pick<Measure, 'id' | 'width' | 'height' | 'unit'>;
}

export interface TransactionMaterialDetailRequest {
    transactions_materials_id?: number;
    arts_id?: number;
    measures_id?: number;
    total?: number;
}

interface Art {
    id: number;
    type: string;
    name: string;
    media_id: string;
    path: string;
    size: string;
    duration: string;
}
