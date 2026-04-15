import { Timezone } from '@modules/admin/settings/general/cities/cities.model';
import { IncidencesTypes } from '@shared/models/incidence-types.models';

export interface ClientSettings {
    id: number;
    notify: Notify;
    categories_to_notify: number[];
    status_categories_to_notify: number[];
    status_schedule_to_notify: number;
    demos_visibility: DemosVisibility;
    campaigns_categories_responsables_id: number[];
    date_format: string;
    default_arts_id: number;
    default_instructions_id: number;
    incidences_notification_type: string;
    incidences_notification: IncidencesNotification;
    timezone: Pick<Timezone, 'id' | 'name' | 'abbr' | 'offset'>;
    language: Language;
    currency: Currency;
    default_distribution_types_id: number;
    default_incidences_categories_id: number;
    required_advertiser_tin: boolean;
    quality_art: Quality;
    created_at: string;
    updated_at: string;
}

interface Notify {
    email: boolean;
    push: boolean;
    ws: boolean;
}

interface DemosVisibility {
    vve?: boolean;
    mcd?: boolean;
}

type IncidencesNotification = Record<IncidencesTypes, boolean>;

export interface Language {
    id: number;
    name: string;
    abbr: string;
}

export interface Currency {
    id: number;
    name: string;
    code: string;
    minor_unit: number;
}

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
