import { Service } from '@modules/pages/organization/organization.models';
import { Panel } from '@shared/models/panel.models';

export interface ViiaPopSettings {
    id: number;
    enabled: boolean;
    options: Options;
    service: Service;
    contract: Contract;
}

export interface Options {
    default_instructions_id: number | null;
    files_lifetime_days: number;
    watermark: Watermark;
    quality: Quality;
}

interface Watermark {
    desktop: WatermarkItem;
    mobile: WatermarkItem;
    web: WatermarkItem;
}

interface WatermarkItem {
    enabled: boolean;
    type: DateVisualizationTypes;
}

export type DateVisualizationTypes = 'date' | 'timestamp';

interface Quality {
    desktop: QualityItem;
    mobile: QualityItem;
    web: QualityItem;
}

interface QualityItem {
    image: QualityTypes | null;
    video: QualityTypes | null;
}

export type QualityTypes = 'low' | 'medium' | 'high' | 'original';

export interface Contract {
    id: number;
    date_hire: string;
    expiration_date: null;
    enabled: boolean;
}

export const panelList: Panel[] = [
    {
        id: 'general',
        icon: 'heroicons_outline:cog',
        title: 'general.label',
        description: 'general_pop_settings.description',
    },
];
