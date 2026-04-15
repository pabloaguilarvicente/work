import { MaterialCategory } from '@modules/admin/settings/general/material-categories/material-categories.model';

export interface Material {
    id: number;
    name: string;
    description: string | null;
    cost: number;
    category: MaterialCategory;
}

export interface MaterialRequest {
    name: string;
    description: string | null;
    cost: number;
    categories_id: number;
}
