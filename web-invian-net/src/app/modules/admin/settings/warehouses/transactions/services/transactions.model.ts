import { Serie } from '@modules/admin/settings/general/series/series.model';
import { TransactionCategory } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.model';
import { Warehouse } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';
import { Person } from '@shared/models/person.model';

export interface Transaction {
    id: number;
    transactions_type: string;
    status: string;
    code: string;
    serie: Pick<Serie, 'id' | 'name' | 'prefix' | 'description'>;
    warehouse: Pick<Warehouse, 'id' | 'name' | 'description' | 'code' | 'city'>;
    category: TransactionCategory;
    user: (Pick<Person, 'id' | 'name' | 'lastname' | 'email' | 'avatar_url'> & { users_id: number }) | null;
    description: string | null;
}

export interface TransactionRequest {
    series_id: number;
    warehouse_id: number;
    transaction_type: string;
    categories_id: number;
    users_id: number | null;
    description: string | null;
}
