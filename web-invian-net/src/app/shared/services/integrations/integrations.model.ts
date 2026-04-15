import { IntegrationsThirdParty } from '@shared/services/integrations/third-party/third-party.model';

export enum IntegrationId {
    SPOTCHART = 1,
    /** 4YouSee is ViiA Smart Player */
    FOURYOUSEE = 2,
    INVIAN = 3,
    HIVESTACK = 4,
    PLACE_EXCHANGE = 5,
    MAGNITE = 6,
    IVC = 7,
    OUTCON = 8,
    ADMOOH = 9,
    ADSMOVIL_OOH = 10,
    LATIN_AD = 11,
    BEEYOND = 12,
    VIOOH = 13,
    VISTAR_MEDIA = 14,
}

export interface Integration {
    id: number;
    token: string | null;
    enabled: boolean;
    configurations: IntegrationConfigurationType;
    third_party: IntegrationsThirdParty;
}

type IntegrationConfigurationType =
    | IntegrationConfiguration
    | IntegrationConfigurationHivesTack
    | IntegrationConfigurationMagnite
    | IntegrationConfigurationPlaceExchange
    | IntegrationConfigurationIVC
    | IntegrationConfigurationOutcon
    | IntegrationConfigurationAdmooh
    | IntegrationConfigurationAdsmovilOOH
    | IntegrationConfigurationLatinAd
    | IntegrationConfigurationBeeyond
    | IntegrationConfigurationViooh
    | IntegrationConfigurationVistarMedia;

export interface IntegrationConfiguration {
    routes?: string[] | null;
    executable?: string | null;
    path?: string | null;
    ports?: number[] | null;
}

export interface IntegrationConfigurationHivesTack {
    url: string;
    access_key: string;
    secret_key: string;
}

export interface IntegrationConfigurationMagnite {
    url: string;
    username: string;
    password: string;
    account_id: string;
    site_id: string;
    size_id: string;
    zone_id: string;
}

export interface IntegrationConfigurationPlaceExchange {
    url: string;
    username: string;
    password: string;
    org_id: string;
}

export interface IntegrationConfigurationIVC {
    token: string;
    operation_types: number[];
    synchronization_interval: number;
    vehicle_code: number;
}

export interface IntegrationConfigurationOutcon {
    url: string;
    publisher_id: string;
}

export interface IntegrationConfigurationAdmooh {
    url: string;
    access_token: string;
    company_id: string;
}

export interface IntegrationConfigurationAdsmovilOOH {
    token: string;
    url: string;
}

export interface IntegrationConfigurationLatinAd {
    url: string;
}

export interface IntegrationConfigurationBeeyond {
    url: string;
}

export interface IntegrationConfigurationViooh {
    url: string;
    pop_url: string;
    ad_controller_url: string;
    api_key: string;
    pop_api_key: string;
    market: string;
}

export interface IntegrationConfigurationVistarMedia {
    url: string;
    network_id: string;
    api_key: string;
}
