/* eslint-disable @typescript-eslint/no-explicit-any */
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { ChildrenTemporaryArt } from '@modules/admin/cms/arts/arts.model';
import { ArtDates } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { Opportunity } from '@modules/nucleooh/opportunities/opportunity.model';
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
    opportunities: number | number[];
}

export interface TemporaryArt {
    id: number;
    request?: Request;
    arts_temporary_id: number;
    status: ProcessStatus;
    name: string;
    path: string;
    type: FileTypes;
    size: number;
    duration: number;
    description: string | null;
    verified?: Person;
    replacement_of?: any;
    observation?: string;
    created_at?: string;
    updated_at?: string;
    media_id: string;
    client: Client;
}

export interface TemporaryArtCreate {
    clients_id: number;
    name: string;
    type: string;
    path: string;
    size: number;
    duration: number;
    description: string;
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

// Arts assigned to the campaign with dates
export interface OpportunityArtDates {
    finish_date: string;
    id: number;
    start_date: string;
    created_at: string;
    updated_at: string;
    art_temporary: ArtDates;
    opportunity: Opportunity;
    children?: ChildrenTemporaryArt[];
}
