import { Discount } from '@modules/admin/settings/general/discounts/discounts.model';

export interface DiscountTier {
    id: number;
    position: number;
    lower_limit: number;
    upper_limit: number;
    type: string;
    value: number;
    maximum_value: number | null;
    discount: Discount;
}

export interface DiscountTierPayload {
    position: number;
    lower_limit: number | null;
    upper_limit: number | null;
    type: string;
    value: number;
    maximum_value: number | null;
}
