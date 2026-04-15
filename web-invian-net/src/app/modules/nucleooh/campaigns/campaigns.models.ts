/* eslint-disable @typescript-eslint/no-explicit-any */
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Art, Operation } from '@modules/admin/cms/arts/arts.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { Currency } from '@shared/models/client-settings.models';
import { DateBy, Person } from '@shared/models/profile.models';
import { BasicSelector } from '@shared/models/simple.model';
import { Metadata } from '@shared/services/reports/reports.model';

export interface NucleoohStepTab {
    resultLength: number;
    index: string;
}
interface Payment {
    id: number;
    amount: number;
    amount_usd: number;
    transaction_id: string;
    currency: Currency;
}

export interface Campaign {
    id: number;
    name: string;
    description: string;
    total_faces?: number;
    contract_code: string;
    start_date: string;
    finish_date: string;
    amount: number;
    status: string;
    payment?: Payment;
    origin?: string;
    responsable: Person;
    advertiser: Advertiser;
    operation: Operation;
    created_at: string;
    created_by: number;
    updated_at: string;
    updated_by: number;
    client: Client;
}

export interface CampaignTotals {
    total_licences: number;
    total_arts: number;
}

export interface Summary {
    break: number;
    total: number;
    pending: number;
    cancelled: number;
    finalized: number;
    in_process: number;
}

export interface CampaignChange<T> {
    action: 'add' | 'remove' | null;
    value: T[] | null;
    currentValue: T[];
}

export interface CampaignDistribution extends ViiaSmartPlayer {
    id: number;
    unit: IUnit;
    face: IFace;
    city: City;
    arts?: DistributionArt[];
}

export interface ViiaSmartPlayer {
    type?: string;
    available_seconds?: number;
    available_reproduction?: number;
    available_cpm?: number;
    shopping_reproduction?: number;
    shopping_impresion?: number;
    shopping_currency?: number;
}

export interface DistributionArt {
    id: number;
    art: Art;
}

export interface CampaignFaceArtRequest {
    campaigns_arts_id: number;
    campaigns_units_faces_id: number;
}

export interface CampaignReport {
    id: number;
    type?: string;
    status?: string;
    url?: string;
    size?: number;
    name?: string;
    is_published?: boolean;
    pending?: DateBy;
    finalized?: DateBy;
    published?: any;
    template?: Template;
    campaign?: Campaign;
    advertiser?: Advertiser;
    service?: Service;
    summary?: Metadata;
    created_at?: string;
    created_by?: Person;
}

export interface CampaignFaceSettings {
    suggested_duration?: number;
    guaranteed_views_per_day?: number;
    editable: boolean;
    selectable_faces: string;
}

export enum DistributionType {
    FACE = 'faces',
    ELEMENT_TYPE = 'element_types',
    UNIT_TYPE = 'unit_types',
    CITY = 'cities',
    MEASURE = 'measure_types',
    TAG = 'tags',
}

export interface DistributionTypeRequest {
    grouped_by: DistributionType;
    campaign: number;
}

export interface DistributionTypeAddFacesRequest {
    campaigns_id: number;
    length: number;
    types_units_id?: number;
    cities_id?: number;
    measures_types_id?: number;
    tags_id?: number;
    element_type?: ElementTypes;
}

export interface DistributionTypeResponse extends ViiaSmartPlayer {
    id: number | string;
    name: string;
    total: number;
    arts?: DistributionArt[];
}

export interface DistributionTypeAddRequest {
    type: DistributionType;
    campaign: number;
    data: DistributionTypeAddPayload;
}

export interface DistributionCriteriaAddArtsRequest {
    campaigns_id: number;
    campaigns_arts_id: number;
    new_campaigns_arts_id?: number;
    cities?: number[];
    faces_element_types?: number[];
    unit_types?: number[];
}

export interface DistributionCriteriaAddArtsResponse {
    error: boolean;
    message: string;
    affected_row: number;
}

interface DistributionTypeAddPayload {
    id: number | string;
    arts: number[];
    count: number;
}

export const GROUPING_TYPES: BasicSelector[] = [
    {
        label: 'distribution.type.face',
        value: DistributionType.FACE,
    },
    {
        label: 'distribution.type.element_type',
        value: DistributionType.ELEMENT_TYPE,
    },
    {
        label: 'distribution.type.unit_type',
        value: DistributionType.UNIT_TYPE,
    },
    {
        label: 'distribution.type.city',
        value: DistributionType.CITY,
    },
    {
        label: 'distribution.type.dimension',
        value: DistributionType.MEASURE,
    },
    {
        label: 'distribution.type.tag',
        value: DistributionType.TAG,
    },
];

export interface RequestsAddArtBody {
    request_units_faces_id: number;
    request_arts_id: number;
}
