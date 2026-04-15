import { Client, Contract, Service } from '@modules/pages/organization/organization.models';

export interface NucleoohSettings {
    id: number;
    enabled: boolean;
    options: Options;
    contract: Contract;
    client: Pick<Client, 'id' | 'name' | 'business_name'>;
    service: Pick<Service, 'id' | 'name' | 'abbr'>;
    created_at: string;
    updated_at: string;
}

export interface Options {
    opportunities: Opportunities;
    advertiser_contact: AdvertiserContact;
}

interface Opportunities {
    notifications: Notifications;
    notification_type_for_affected_faces: string;
}

interface Notifications {
    schedules_id: number | null;
    pre_expiry_hours: number | null;
}

interface AdvertiserContact {
    navigations: Navigations;
    opportunity_types_ids: number[];
    default_opportunity_type_id: number;
}

interface Navigations {
    campaigns: boolean;
    mercadooh: boolean;
    opportunities: boolean;
}
