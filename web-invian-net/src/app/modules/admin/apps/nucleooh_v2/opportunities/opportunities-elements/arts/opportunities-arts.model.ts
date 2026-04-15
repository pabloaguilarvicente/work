/* eslint-disable @typescript-eslint/no-explicit-any */
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { ArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { ChildrenTemporaryArt } from '@modules/admin/cms/arts/arts.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Person } from '@shared/models/profile.models';
import { QueryParams } from '@shared/models/query-params';

export interface CreateOpportunityArt {
    opportunities_id: number;
    arts_temporary_id: number;
    generate_dates: boolean;
}

export interface ArtDatesParams extends QueryParams {
    opportunities_arts: number;
    ranges: DateRange<string>;
    with_schedule: boolean;
    opportunities: number;
}

export interface TemporaryArt {
    id: number;
    name: string;
    description: string | null;
    path: string;
    type: FileTypes;
    size: number;
    duration: number;
    request?: Request;
    arts_temporary_id: number;
    status: ProcessStatus;
    verified?: Person;
    replacement_of?: any;
    observation?: string;
    created_at?: string;
    updated_at?: string;
    client?: Client;
}

export interface OpportunityArt {
    id: number;
    type: string;
    art_temporary: TemporaryArt;
    opportunity: Opportunity;
    advertiser: Advertiser;
    verified: Person;
    client: Client;
    created_at: string;
    updated_at: string;
}

export interface OpportunityArtReplace {
    opportunities_arts_id: number;
    arts_temporary_id: number;
    generate_dates: boolean;
}

// Arts assigned to the campaign with dates
export interface OpportunityArtDates {
    finish_date: string;
    id: number;
    start_date: string;
    created_at: string;
    updated_at: string;
    art_temporary: ArtDates;
    opportunity: Opportunity;
    with_schedule?: boolean;
    children?: ChildrenTemporaryArt[];
}
