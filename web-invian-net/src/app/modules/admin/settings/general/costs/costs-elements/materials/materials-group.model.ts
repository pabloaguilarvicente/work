import { Material } from '@modules/admin/settings/general/materials/materials.model';

export interface MaterialsGroup extends Material {
    selected?: boolean;
}

export interface MaterialsGroupPayload {
    materials_id: number;
    costs_id: number;
}
