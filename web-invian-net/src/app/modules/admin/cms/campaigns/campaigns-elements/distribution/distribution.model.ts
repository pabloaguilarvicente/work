import { UnitFaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { ArtDates, CampaignArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { ArtSchedule } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { CustomReproductions } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions.model';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit, Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { QueryParams } from '@shared/models/query-params';

export interface CampaignFaceAndAvailability {
    faces: CampaignFace[];
    unitFacesAvailable: Map<number, UnitFaceAvailability>;
    total: number;
}

export interface CampaignFaceArtDates {
    campaign: CampaignDistributed;
    date: CampaignArtDates;
    id: number;
    is_digital: boolean;
    sale_value: number;
    auto_adjust: boolean;
    unit: Unit;
    face: IFace;
    art: ArtDates;
    duration?: number;
    with_schedule: boolean;
    with_reproductions: boolean;
}

export interface CampaignFaceArtDatesParams extends QueryParams {
    clients: number;
    campaigns: number;
    opportunity_faces: number;
    faces: number;
    campaigns_arts_dates: number;
    campaigns_arts: number;
    arts: number;
    date: string;
    start_between: DateRange<string>;
}

export interface CampaignFaceArtDatesCreate {
    campaigns_units_faces_id: number;
    campaigns_arts_dates_id: number;
    sale_value: number;
    duration?: number | null;
}

export interface CampaignDistributed extends Campaign {
    face: {
        id: number;
        is_digital: boolean;
    };
    art: {
        id: number;
        type: 'digital' | 'mixed';
    };
}

export interface CampaignFaceAvailabilityInput {
    art_distribution_type: 'assign' | 'replace' | 'unassign';
    opportunity_arts_dates_id_to_assign?: number;
    opportunity_arts_dates_id_to_unassign?: number;
    campaigns_id: number;
    sale_value: number;
    face_element_type?: 'static' | 'digital';
    cities_id?: number;
    units_types_id?: number;
    faces_types_id?: number;
    paginate: boolean;
}

export interface CampaignDistributed extends Campaign {
    face: {
        id: number;
        is_digital: boolean;
    };
    art: {
        id: number;
        type: 'digital' | 'mixed';
    };
}

export interface ArtDatesSelector extends CampaignArtDates {
    gif_url: string;
    image_url: string;
    video_url: string;
}

export interface CampaignFacesWithArts extends ViiaSmartPlayer {
    arts?: CampaignFaceArtDates[];
    city: City;
    face: IFace;
    id: number;
    unit: IUnit;
    distribution: DistributionType;
}

export interface CampaignFaceArtRequest {
    campaigns_arts_dates_id: number;
    campaigns_units_faces_id: number;
    sale_value: number;
    auto_adjust: boolean;
    duration?: number;
    schedules?: Partial<ArtSchedule>[];
    reproductions?: Omit<CustomReproductions, 'campaigns_faces_arts_id'>[];
}

export interface DistributionCriteriaAddArtsRequest {
    campaigns_id?: number;
    campaign_arts_dates_id_to_unassign?: number;
    campaign_faces: number[];
    campaign_arts_dates_id_to_assign?: number;
    sale_value?: number;
}

export interface DistributionCriteriaAddArtsResponse {
    affected_row: number;
    error: boolean;
    message: string;
}

export interface ViiaSmartPlayer {
    available_cpm?: number;
    available_reproduction?: number;
    available_seconds?: number;
    shopping_currency?: number;
    shopping_impresion?: number;
    shopping_reproduction?: number;
    type?: string;
}

export interface CampaignFaceQuickActionsResponse extends CampaignFace {
    available: boolean;
}
