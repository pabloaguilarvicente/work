import { DateRange } from '@invian/pipes/dates/dates.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit, Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { OpportunityArtDates } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import {
    ArtDates,
    OpportunityFace,
} from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { Opportunity } from '@modules/nucleooh/opportunities/opportunity.model';
import { Client } from '@modules/pages/organization/organization.models';
import { QueryParams } from '@shared/models/query-params';

export interface OpportunityFaceArtDates {
    opportunity: OpportunityDistributed;
    date: OpportunityArtDates;
    id: number;
    is_digital: boolean;
    sale_value: number;
    auto_adjust: boolean;
    unit: Unit;
    face: IFace;
    art_temporary: ArtDates;
    duration?: number;
}

export interface OpportunityFaceArtDatesParams extends QueryParams {
    clients: number;
    opportunities: number | number[];
    opportunities_faces: number;
    faces: number;
    opportunities_arts_dates: number;
    opportunities_arts: number;
    arts: number;
    date: string;
    start_between: DateRange<string>;
}

export interface OpportunityFaceArtDatesCreate {
    opportunities_units_faces_id: number;
    opportunities_arts_dates_id: number;
    sale_value: number;
    duration: number;
}

export interface OpportunityDistributed extends Opportunity {
    face: {
        id: number;
        is_digital: boolean;
    };
    art: {
        id: number;
        type: 'digital' | 'mixed';
    };
}

export interface OpportunityFaceAvailabilityInput {
    art_distribution_type: 'assign' | 'replace' | 'unassign';
    opportunity_arts_dates_id_to_assign?: number;
    opportunity_arts_dates_id_to_unassign?: number;
    opportunities_id: number;
    sale_value: number;
    face_element_type?: 'static' | 'digital';
    cities_id?: number;
    units_types_id?: number;
    paginate: boolean;
}

export interface OpportunityDistributed extends Opportunity {
    face: {
        id: number;
        is_digital: boolean;
    };
    art: {
        id: number;
        type: 'digital' | 'mixed';
    };
}

export interface ArtDatesSelector extends OpportunityArtDates {
    art: ArtDates;
    gif_url: string;
    image_url: string;
    video_url: string;
}

export interface OpportunityFacesWithArts extends ViiaSmartPlayer {
    arts?: OpportunityFaceArtDates[];
    city: City;
    face: IFace;
    id: number;
    unit: IUnit;
    opportunity: Opportunity;
    client: Client;
    distribution?: DistributionType;
}

export interface OpportunityFaceArtRequest {
    opportunities_arts_dates_id: number;
    opportunities_units_faces_id: number;
    sale_value: number;
    auto_adjust: boolean;
    duration: number;
}

export interface DistributionCriteriaAddArtsRequest {
    opportunities_id?: number;
    opportunity_arts_dates_id_to_unassign?: number;
    opportunity_faces: number[];
    opportunity_arts_dates_id_to_assign?: number;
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

export interface ArtDatesSelector extends OpportunityArtDates {
    gif_url: string;
    image_url: string;
    video_url: string;
}

export interface OpportunityFaceQuickActionsResponse extends OpportunityFace {
    available: boolean;
}
