import { Contract, Service } from '@modules/pages/organization/organization.models';
import { Panel } from '@shared/models/panel.models';

export interface BoardSettings {
    id: number;
    enabled: boolean;
    options: BoardSettingsOptions;
    service: Service;
    contract: Contract;
    created_at: string;
    updated_at: string;
}

export interface BoardSettingsOptions {
    is_verified: boolean;
    default_period: number;
    targets_units_types: {
        value: string;
    };
    exclude_availability: number[];
    show_image_timestamp: boolean;
    targets_executives_sales: {
        name: string;
        description: string;
        limit_amount: number;
    };
    quality: Quality;
}

export const panelList: Panel[] = [
    {
        id: 'general',
        icon: 'heroicons_outline:cog',
        title: 'general.label',
        description: 'settings.general_board',
    },
];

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
