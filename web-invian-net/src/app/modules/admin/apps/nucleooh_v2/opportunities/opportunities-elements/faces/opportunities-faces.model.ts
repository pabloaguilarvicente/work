import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Person } from '@shared/models/person.model';

export interface OpportunityFace {
    id: number;
    status: string;
    observation: string;
    is_digital: boolean;
    opportunity: Opportunity;
    distribution: DistributionType;
    face: IFace;
    unit: IUnit;
    city: City;
    state: State;
    advertiser: Advertiser;
    verified: Person;
    client: Client;
    created_at: string;
    updated_at: string;
}

export interface BulkUpdateOpportunityFacesDistributionType {
    opportunity_faces: number[];
    distribution_types_id: number;
}

export interface CreateByGroupOpportunityFace {
    opportunity?: number;
    opportunities_id?: number; // deprecated
    city?: number;
    cities_id?: number; // deprecated
    face_element_type?: string;
    length: number;
    measure_type?: number;
    measures_types_id?: number; // deprecated
    tag?: number;
    tags_id?: number; // deprecated
    unit_type?: number;
    units_types_id?: number; // deprecated
    availability_type?: AvailabilityType;
    distribution_type?: number;
    distribution_types_id?: number; // deprecated
}

export interface CreateOpportunityFace {
    opportunities_id: number;
    units_faces_id: number;
    distribution_types_id: number;
}

export interface ArtDates {
    id: number;
    name: string;
    description?: string;
    path: string;
    type: FileTypes;
    size: number;
    duration: number;
    origin: string;
    assignable_to_face_type?: 'digital' | 'mixed';
    opportunities_arts_id?: number;
    aspect_ratio?: `${number}:${number}`;
}
