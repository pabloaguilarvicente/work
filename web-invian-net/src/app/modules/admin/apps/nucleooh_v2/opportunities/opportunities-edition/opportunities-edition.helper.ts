import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';

export function isFinished(opportunity: Opportunity): boolean {
    return opportunity.status === 'approved' || opportunity.status === 'rejected' || opportunity.status === 'expired';
}
