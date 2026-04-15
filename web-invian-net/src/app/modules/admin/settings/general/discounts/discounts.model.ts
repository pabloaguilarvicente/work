import { DiscountCategory } from '@modules/admin/settings/general/discount-categories/discount-categories.model';

export interface Discount {
    id: number;
    name: string;
    description: string | null;
    tier_criterion: string;
    type: string;
    status: string;
    start_date: string | null;
    finish_date: string | null;
    active: boolean;
    category: DiscountCategory | null;
}

export interface DiscountPayload {
    name: string;
    description: string | null;
    discount_categories_id: number | null;
    tier_criterion: string;
    active: boolean;
    start_date: string;
    finish_date: string | null;
}
