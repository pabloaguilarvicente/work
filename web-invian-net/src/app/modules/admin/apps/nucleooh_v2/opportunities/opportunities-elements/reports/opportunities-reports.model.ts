/* eslint-disable @typescript-eslint/no-explicit-any */
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { Service } from '@modules/pages/organization/organization.models';
import { DateBy, Person } from '@shared/models/profile.models';
import { Metadata } from '@shared/services/reports/reports.model';

export interface OpportunityReport {
    advertiser?: Advertiser;
    opportunity?: Opportunity;
    created_at?: string;
    created_by?: Person;
    finalized?: DateBy;
    id: number;
    is_published?: boolean;
    name?: string;
    pending?: DateBy;
    published?: any;
    service?: Service;
    size?: number;
    status?: string;
    summary?: Metadata;
    template?: Template;
    type?: string;
    url?: string;
}
