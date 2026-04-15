/* eslint-disable @typescript-eslint/no-explicit-any */
import { Payment } from '@modules/admin/apps/mercadooh/campaigns/mercadooh-campaigns';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Operation } from '@modules/admin/cms/arts/arts.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { DateBy, Person } from '@shared/models/profile.models';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { Metadata } from '@shared/services/reports/reports.model';

// Interfaces for the tab "Basic Information" in the campaign details
export interface Campaign {
    advertiser: Advertiser;
    amount: number | null;
    client?: Client;
    contract_code?: string;
    created_at: string;
    created_by: number | null;
    description: string;
    finish_date: string;
    id: number;
    name: string;
    operation: Operation;
    origin?: Origin;
    payment?: Payment;
    responsable: Person;
    start_date: string;
    status: string;
    total: VSPDetails;
    updated_at: string;
    updated_by: number;
    sale_type: string;
    campaign_id?: number;
    settings: CampaignsConfiguration;
}

export interface CampaignsConfiguration {
    id: number;
    sale_type: FaceSaleType;
    art_configuration: ArtSetup;
}

export interface VSPDetails {
    arts: number;
    arts_without_faces: number | null;
    faces_digital: number;
    faces_digital_without_arts: number | null;
    faces_static: number;
    faces_static_without_arts: number | null;
    guaranteed_reproductions: number | null;
    impacts: number;
    reports: number;
    price: number;
    cost: number;
    faces_static_collisions: number;
    faces_digital_collisions: number;
}

/**
 * @remarks This model is the same as {@link RequestSettings} but
 * the summary property could be added in the future
 */
export interface CampaignSettings {
    mode: 'create' | 'update';
    editable: {
        basicInformation: boolean;
        faces: boolean;
        arts: boolean;
        distribution: boolean;
        reports: boolean;
        notifications: boolean;
        summary: boolean;
    };
    fullfilled: {
        basicInformation: any;
        faces: number | null;
        arts: number | null;
        distribution: boolean;
        reports: number | null;
        notifications: number | null;
        summary: number | null;
    };
}

export interface CampaignSummary {
    active: number;
    finalized: number;
    scheduled: number;
    total: number;
}

// Interfaces for the tab "Arts" in the campaign details
export interface UploadArtResponse {
    id: number;
    name: string;
    media_id: string;
    path: string;
    type: string;
    size: number;
    duration: string;
    hash: string;
    total: number;
    campaigns: number;
    origin: string;
    campaign: Campaign;
    responsable: Person;
    advertiser: Advertiser;
    operation: Operation;
    created_at: string;
    created_by: number;
    updated_at: string;
    updated_by: number;
    request_post_update: boolean;
}

// Interfaces for the tab "Reports" in the campaign details
export interface CampaignReport {
    advertiser?: Advertiser;
    campaign?: Campaign;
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

export enum ArtSetup {
    AUTOMATIC = 'automatic',
    MANUAL = 'manual',
    DAYS = 'days',
    DATES = 'dates',
    DAYS_TIMES = 'days_with_times',
    DATES_TIMES = 'dates_with_times',
}

export const ART_SCHEDULER_SETUP = [ArtSetup.DAYS, ArtSetup.DATES, ArtSetup.DAYS_TIMES, ArtSetup.DATES_TIMES];
