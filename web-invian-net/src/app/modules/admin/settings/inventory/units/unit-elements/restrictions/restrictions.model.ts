import { Restriction } from '@modules/admin/settings/inventory/restrictions/restrictions.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';

export interface UnitRestriction {
    id: number;
    unit: Unit;
    restriction: Restriction;
}

export interface UnitRestrictionRequest {
    units_id?: number | null;
    restrictions_id?: number | null;
}
