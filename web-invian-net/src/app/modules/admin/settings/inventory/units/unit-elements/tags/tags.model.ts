import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';

export interface UnitTag {
    id: number;
    tag: Tag;
}

export interface UnitTagRequest {
    units_id?: number | null;
    tags_id?: number | null;
}
