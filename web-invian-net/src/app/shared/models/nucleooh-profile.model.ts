import { PersonSettings } from '@modules/pages/profile/appearance/person-settings.model';
import { ClientSettings } from '@shared/models/client-settings.models';
import { Person } from '@shared/models/profile.models';

export interface NucleoohProfile {
    id: number;
    reload_password: boolean;
    last_login?: string;
    is_verified?: boolean;
    person: Person;
    setting?: PersonSettings;
    clients: NucleoohClient;
}

export interface NucleoohConfigs {
    client: NucleoohClient;
    options: Options;
}

export interface NucleoohClient {
    id: number;
    name: string;
    business_name: string;
    services: number[];
    options: Options;
    settings: ClientSettings;
}

interface Options {
    advertiser_contact: {
        navigations: Navigations;
        requests: Requests;
        default_opportunity_type_id: number | null;
        opportunity_types_ids: number[];
    };
    default_closure_id: number | null;
    default_distribution_type_id: number | null;
}

interface Navigations {
    campaigns: boolean;
    mercadooh: boolean;
    requests: boolean;
    opportunities: boolean;
}

interface Requests {
    allowed_types: string[];
}

export interface NucleoohClients {
    requests: NucleoohClient[];
    campaigns: NucleoohClient[];
    mercadooh: NucleoohClient[];
    opportunities: NucleoohClient[];
}
