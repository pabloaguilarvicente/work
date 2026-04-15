/* eslint-disable @typescript-eslint/no-explicit-any */

export interface Contact {
    id: number;
    persons_id: number;
    phone: string;
    annex: any;
    name: string;
    lastname: string;
    avatar_url: string;
    email: string;
    advertiser: Advertiser;
    created_at: string;
    updated_at: string;
    advertisers_id?: number;
    gender: 'm' | 'f';
}

export interface ContactRequest extends Contact {
    redirect: string;
}

export interface Advertiser {
    id: number;
    name: string;
    business_name: string | null;
    description: string | null;
    priority: string;
    type: Type | null;
    tin: string | null;
    address: string | null;
    color: AdvertiserColor | null;
    icon_url: string | null;
    logo_url: string | null;
    email: string | null;
    phone: string | null;
    origin: string;
    configuration?: AdvertiserConfiguration;
    enabled: boolean;

    agency?: Agency;
    is_agency?: boolean;

    created_at?: string;
    created_by?: number;
    updated_at?: string;
    updated_by?: number;
}

export interface Type {
    id: number;
    name: string;
    description: string | null;
}

export interface Agency {
    id: number;
    name: string;
    business_name: string | null;
    description: string | null;
    priority: string;
    type: Type | null;
    tin: string | null;
    address: string;
    color: AdvertiserColor | null;
    logo_url: string | null;
    icon_url: string | null;
    email: string | null;
    phone: string | null;
    origin: string;

    is_agency?: boolean;

    created_at?: string;
    created_by?: number;
    updated_at?: string;
    updated_by?: number;
}

export interface AdvertiserColor {
    primary_bg: string;
    secondary_bg: string;
    primary_text: string;
    secondary_text: string;
}

export interface AgencyRequest extends Partial<Agency> {
    types_advertisers_id?: number | null;
}

export interface AdvertiserRequest extends Partial<Advertiser> {
    types_advertisers_id?: number | null;
}

export enum AdvertisingEntity {
    Advertiser = 'advertiser',
    Agency = 'agency',
}

export interface AdvertiserConfiguration {
    payment: number;
    inventory: Record<string, number>;
}
