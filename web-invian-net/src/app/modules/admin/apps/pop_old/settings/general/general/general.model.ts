import { Service } from "@modules/pages/organization/organization.models";

export interface Popv1Settings {
    id: number;
    options: Options;
    service: Pick<Service, 'id' | 'name' | 'abbr'>;
    contract: Contract;
    created_at: string;
    updated_at: string;
}

export interface Contract {
    id: number;
    date_hire: string;
    expiration_date: string | null;
    enabled: boolean;
}

export interface Options {
    quality: Quality;
    show_image_timestamp: boolean;
}

export interface Quality {
    web: Desktop;
    mobile: Desktop;
    desktop: Desktop;
}

export interface Desktop {
    image: string;
}

export type QualityTypes = 'low' | 'medium' | 'high' | 'original';

