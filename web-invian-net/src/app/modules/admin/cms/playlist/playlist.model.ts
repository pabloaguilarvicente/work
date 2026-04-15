import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { BasicSelector } from '@shared/models/simple.model';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';

export interface Playlist {
    art_id: number | null;
    media_id: string;
    art_type: FileTypes;
    duration: number;
    start_time: string;
    auto_adjust: boolean;
    distribution_type: string | null;
    is_default_art: boolean;
    campaign_id: number | null;
    third_party_id: IntegrationId | null;
    reproduced?: boolean;
    programmed?: boolean;
    origin?: Origin;
    is_sale?: boolean;
    monetization?: PlaylistMonetization | null;
    art?: ArtPlaylist | null;
    campaign?: CampaignPlaylist | null;
}

type PlaylistMonetization = 'direct_sale' | 'programmatic_sale' | 'house_ads';

export interface PlaylogFillrate {
    total: number;
    reproduced: number;
    scheduled: number;
    compliance_rate: number;
}

export interface ProgrammaticEfficiency {
    total: number;
    programmatic: number;
    not_programmatic: number;
    compliance_rate: number;
}

export interface UpdateDate {
    playlist: Date | null;
    playlog: Date | null;
}

export type ArtPlaylist = Pick<
    Art,
    'id' | 'name' | 'media_id' | 'path' | 'size' | 'type' | 'duration' | 'campaigns' | 'campaign' | 'origin'
>;

export type CampaignPlaylist = Pick<Campaign, 'id' | 'name' | 'origin'>;

export const HOURS_LIST: BasicSelector[] = [
    {
        label: '00:00',
        value: '00',
    },
    {
        label: '01:00',
        value: '01',
    },
    {
        label: '02:00',
        value: '02',
    },
    {
        label: '03:00',
        value: '03',
    },
    {
        label: '04:00',
        value: '04',
    },
    {
        label: '05:00',
        value: '05',
    },
    {
        label: '06:00',
        value: '06',
    },
    {
        label: '07:00',
        value: '07',
    },
    {
        label: '08:00',
        value: '08',
    },
    {
        label: '09:00',
        value: '09',
    },
    {
        label: '10:00',
        value: '10',
    },
    {
        label: '11:00',
        value: '11',
    },
    {
        label: '12:00',
        value: '12',
    },
    {
        label: '13:00',
        value: '13',
    },
    {
        label: '14:00',
        value: '14',
    },
    {
        label: '15:00',
        value: '15',
    },
    {
        label: '16:00',
        value: '16',
    },
    {
        label: '17:00',
        value: '17',
    },
    {
        label: '18:00',
        value: '18',
    },
    {
        label: '19:00',
        value: '19',
    },
    {
        label: '20:00',
        value: '20',
    },
    {
        label: '21:00',
        value: '21',
    },
    {
        label: '22:00',
        value: '22',
    },
    {
        label: '23:00',
        value: '23',
    },
];
