import { IntegrationId } from '@shared/services/integrations/integrations.model';

export interface IntegrationsThirdParty {
    id: number;
    name: string;
    description: string | null;
    logo_url: string | null;
    type: IntegrationsThirdPartyType;
    enabled: boolean;
}

export type IntegrationsThirdPartyType = (typeof IntegrationsThirdPartyTypes)[keyof typeof IntegrationsThirdPartyTypes];

export enum IntegrationsThirdPartyTypes {
    PROGRAMMATIC_SSP = 'programmatic_ssp',
    PROGRAMMATIC_DSP = 'programmatic_dsp',
    AUDIT = 'audit',
    PLATFORM = 'platform',
}

export enum Origin {
    SPOTCHART = 'spotchart',
    FOURYOUSEE = '4yousee',
    INVIAN = 'viiamanager',
    MERCADOOH = 'mercadooh',
    HIVESTACK = 'hivestack',
    PLACE_EXCHANGE = 'place_exchange',
    MAGNITE = 'magnite',
    IVC = 'ivc',
    OUTCON = 'outcon',
    ADMOOH = 'admooh',
    ADSMOVIL_OOH = 'adsmovil_ooh',
    LATIN_AD = 'latin_ad',
    BEEYOND = 'beeyond',
    VIOOH = 'viooh',
    VISTAR_MEDIA = 'vistar_media',
}

export interface IntegrationsThirdPartyDecorator {
    key: string;
    logo_url: string;
    icon_url: string;
    label: string;
    description: string;
}

export const integrationsThirdPartyData: Record<number, IntegrationsThirdPartyDecorator> = {
    [IntegrationId.SPOTCHART]: {
        key: Origin.SPOTCHART,
        logo_url: '',
        icon_url: '',
        label: 'integrations.spotchart',
        description: '',
    },
    [IntegrationId.FOURYOUSEE]: {
        key: Origin.FOURYOUSEE,
        logo_url: '',
        icon_url: '',
        label: 'integrations.4yousee',
        description: '',
    },
    [IntegrationId.INVIAN]: {
        key: Origin.INVIAN,
        logo_url: '',
        icon_url: '',
        label: 'integrations.viiamanager',
        description: '',
    },
    [IntegrationId.HIVESTACK]: {
        key: Origin.HIVESTACK,
        logo_url: 'integrations/hivestack.png',
        icon_url: 'integrations/hivestack_icon.png',
        label: 'integrations.hivestack',
        description: 'integrations.hivestack_description',
    },
    [IntegrationId.PLACE_EXCHANGE]: {
        key: Origin.PLACE_EXCHANGE,
        logo_url: 'integrations/place_exchange.png',
        icon_url: 'integrations/place_exchange_icon.png',
        label: 'integrations.place_exchange',
        description: 'integrations.place_exchange_description',
    },
    [IntegrationId.MAGNITE]: {
        key: Origin.MAGNITE,
        logo_url: 'integrations/magnite.png',
        icon_url: 'integrations/magnite_icon.png',
        label: 'integrations.magnite',
        description: 'integrations.magnite_description',
    },
    [IntegrationId.IVC]: {
        key: Origin.IVC,
        logo_url: 'integrations/ivc.png',
        icon_url: 'integrations/ivc_icon.png',
        label: 'integrations.ivc',
        description: 'integrations.ivc_description',
    },
    [IntegrationId.OUTCON]: {
        key: Origin.OUTCON,
        logo_url: 'integrations/outcon.png',
        icon_url: 'integrations/outcon_icon.png',
        label: 'integrations.outcon',
        description: 'integrations.outcon_description',
    },
    [IntegrationId.ADMOOH]: {
        key: Origin.ADMOOH,
        logo_url: 'integrations/admooh.png',
        icon_url: 'integrations/admooh_icon.png',
        label: 'integrations.admooh',
        description: 'integrations.admooh_description',
    },
    [IntegrationId.ADSMOVIL_OOH]: {
        key: Origin.ADSMOVIL_OOH,
        logo_url: 'integrations/adsmovil_ooh.png',
        icon_url: 'integrations/adsmovil_ooh_icon.png',
        label: 'integrations.adsmovil_ooh',
        description: 'integrations.adsmovil_ooh_description',
    },
    [IntegrationId.LATIN_AD]: {
        key: Origin.LATIN_AD,
        logo_url: 'integrations/latin_ad.png',
        icon_url: 'integrations/latin_ad_icon.png',
        label: 'integrations.latin_ad',
        description: 'integrations.latin_ad_description',
    },
    [IntegrationId.BEEYOND]: {
        key: Origin.BEEYOND,
        logo_url: 'integrations/beeyond.png',
        icon_url: 'integrations/beeyond_icon.png',
        label: 'integrations.beeyond',
        description: 'integrations.beeyond_description',
    },
    [IntegrationId.VIOOH]: {
        key: Origin.VIOOH,
        logo_url: 'integrations/viooh.png',
        icon_url: 'integrations/viooh_icon.png',
        label: 'integrations.viooh',
        description: 'integrations.viooh_description',
    },
    [IntegrationId.VISTAR_MEDIA]: {
        key: Origin.VISTAR_MEDIA,
        logo_url: 'integrations/vistar_media.png',
        icon_url: 'integrations/vistar_media_icon.png',
        label: 'integrations.vistar_media',
        description: 'integrations.vistar_media_description',
    },
};
