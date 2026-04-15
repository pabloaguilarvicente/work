/* eslint-disable @typescript-eslint/no-explicit-any */
import { Service } from '@modules/pages/organization/organization.models';
import { Currency } from '@shared/models/client-settings.models';
import { Person } from '@shared/models/profile.models';

export interface Log {
    id: number;
    type: string;
    name: string | null;
    status: string;
    url: string;
    size: number;
    is_published: boolean;
    generated: GeneratedBy | null;
    finalized: FinalizedBy | null;
    published: PublishedBy | null;
    template: Template | null;
    campaign: Campaign | null;
    advertiser: Advertiser | null;
    service: Service | null;
    summary: LogSummary | null;
    created_at: string;
    created_by: Person;
}

interface GeneratedBy {
    at: string;
    by: number;
}

interface FinalizedBy {
    at: string;
    by: number;
}

interface PublishedBy {
    at: string;
    by: number;
}

interface Template {
    id: number;
    name: string;
    platform: string;
    translate: Translate;
    description: string | null;
    type: string;
    namespace: string;
    enabled: boolean;
}

interface Translate {
    name: Description;
    description: Description;
}

interface Description {
    en: null | string;
    es: null | string;
    pt: null | string;
}

export interface Campaign {
    id: number;
    name: string;
    description: string;
    start_date: Date;
    finish_date: Date;
    created_at: string;
}

interface Advertiser {
    id: number;
    name: string;
    color?: any[];
    icon_url?: null;
    logo_url?: null;
    is_agency: boolean;
    business_name: string;
    type?: Service;
}

export interface LogSummary {
    filters?: LogSummaryFilters;
    timestamp?: string;
    title?: string;
    filename?: any;
    currency?: Currency;
    ranges?: Ranges;
    status?: string;
    advertisers?: number;
    responsables?: number;
    faces?: number;
    campaign?: SummaryCampaign;
    filter_by?: string;
    segment?: string;
    executive?: string;
    end?: string;
    start?: string;
    type_licences?: string;
    responsable?: null;
}
export interface LogSummaryFilters {
    ranges?: Ranges | null;
    tasks_id?: number;
    work_orders?: number[] | number;
    type_licences?: string;
    filter_by?: string;
    routes?: null;
    segments?: number;
    campaigns?: null;
    status?: any;
    advertisers?: number;
    responsables?: number;
    end?: string;
    start?: string;
    by?: string;
    diagnostics?: any;
    timestamp?: string;
}

interface Ranges {
    end: string | null;
    start: string | null;
}

export interface SummaryCampaign {
    id: number;
    name: string;
    period: string;
    advertiser: Advertiser;
    start_date: string;
    description: null;
    finish_date: string;
    contract_code?: null;
    end?: string;
    start?: string;
    campaign_id?: number;
    responsable?: CreatedBy;
}

export interface CreatedBy {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
}

export interface Details {
    faces: number;
}
