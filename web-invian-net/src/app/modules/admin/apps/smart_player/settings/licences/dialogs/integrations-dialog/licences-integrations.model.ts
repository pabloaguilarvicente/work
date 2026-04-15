import { Integration } from '@shared/services/integrations/integrations.model';

export interface LicencesIntegration {
    id: number;
    code: string | null;
    caching: boolean;
    synchronized_at: string | null;
    synchronized_status: LicencesIntegrationStatus | null;
    last_sale_at: string | null;
    licence: Licence;
    integration: Integration;
    configurations: LicenceIntegrationConfigurationType;
}

type LicenceIntegrationConfigurationType =
    | LicenceIntegrationConfigurationHivesTack
    | LicenceIntegrationConfigurationPlaceExchange
    | LicenceIntegrationConfigurationOutcon
    | LicenceIntegrationConfigurationAdsmovilOOH
    | LicenceIntegrationConfigurationLatinAd
    | LicencesIntegrationsConfigurationBeeyond
    | LicenceIntegrationConfigurationViooh
    | LicenceIntegrationConfigurationVistarMedia;

export type LicencesIntegrationStatus = 'error' | 'empty' | 'sold';

interface Licence {
    id: number;
    reload_playlist_days: number;
    enabled: boolean;
    visible: boolean;
    unit: Unit;
    face: Face;
}

interface Unit {
    id: number;
    name: string;
    type_element: string;
    address: string;
    coordinates: string;
    type: Type;
    city: Type;
}

interface Face {
    id: number;
    image_url: null;
    type_element: string;
    rating: string;
    description: string;
    type: Type;
}

interface Type {
    id: number;
    name: string;
}

interface LicenceIntegrationConfigurationHivesTack {
    screen_id: string;
}

interface LicenceIntegrationConfigurationPlaceExchange {
    ad_unit_name: string;
}

interface LicenceIntegrationConfigurationOutcon {
    internal_id: string;
}


interface LicenceIntegrationConfigurationAdsmovilOOH {
    uuid: string;
}

interface LicenceIntegrationConfigurationLatinAd {
    uuid: string;
}

interface LicencesIntegrationsConfigurationBeeyond {
    uuid: string;
}

interface LicenceIntegrationConfigurationViooh {
    asset_uuid: string;
}

interface LicenceIntegrationConfigurationVistarMedia {
    venue_id: string;
}
