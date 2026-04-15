import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Serie } from '@modules/admin/settings/general/series/series.model';

export interface Warehouse {
    id: number;
    name: string;
    description: string | null;
    code: string;
    serie: Pick<Serie, 'id' | 'name' | 'prefix'>;
    city: Pick<City, 'id' | 'name'>;
}

export interface WarehouseRequest {
    name: string;
    description: string | null;
    series_id: number;
    cities_id: number;
}
