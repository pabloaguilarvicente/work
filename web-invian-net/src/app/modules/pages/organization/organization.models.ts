import { ClientSettings } from '@shared/models/client-settings.models';
import { Country } from '@shared/models/country.models';

export type Organization = Client;

export interface Client {
    id: number;
    name: string;
    business_name: string;
    nuit: string;
    address: string;
    phone: string;
    services?: Service[];
    country: Country;
    brand: Branding;
    settings: ClientSettings;
}

export interface Service {
    id: number;
    name: string;
    abbr: string;
    description: string | null;
    service_id?: number | null;
}

export interface Branding {
    id: number;
    logo_url: string;
    icon_url: string;
    background_url: string;
    platform_colors?: Colors;
    report_colors?: Colors;
    website?: string;
    social_media?: SocialMedia;
    created_at?: string;
    updated_at?: string;
}

interface Colors {
    primary: string;
}

interface SocialMedia {
    facebook: string;
    instagram: string;
    tiktok: string;
    twitter: string;
    youtube: string;
    linkedin: string;
    [key: string]: string;
}

export interface Carousel {
    id?: number;
    image_url?: string;
}

export interface Step extends Carousel {
    text_translations?: TextTranslation[];
}

export interface TextTranslation {
    lang: string;
    text: string;
}

export type FileTypes = 'logo' | 'icon' | 'preview_url' | 'background';

export interface Contract {
    id: number;
    date_hire: Date;
    expiration_date: null;
    enabled: boolean;
}
