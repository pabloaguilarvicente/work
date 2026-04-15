import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Discount } from '@modules/admin/settings/general/discounts/discounts.model';

export interface OpportunityDiscounts {
    id: number;
    position: number;
    type: string;
    value: number;
    opportunity: Pick<Opportunity, 'id' | 'name' | 'description' | 'amount'>;
    discount: Pick<Discount, 'id' | 'name' | 'description' | 'category'> | null;
}
