import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { GROUPING_TYPES } from '@modules/nucleooh/campaigns/campaigns.models';
import { Opportunity } from '@modules/nucleooh/opportunities/opportunity.model';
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

export interface CreateByGroupOpportunityFace {
    opportunities_id: number;
    cities_id?: number;
    face_element_type?: string;
    length: number;
    measures_types_id?: number;
    tags_id?: number;
    types_units_id?: number;
    availability_type?: AvailabilityType;
    distribution_types_id: number;
}

export interface CreateOpportunityFace {
    opportunities_id: number;
    units_faces_id: number;
    distribution_types_id: number;
}

export interface ArtDates {
    description?: string;
    duration: number;
    id: number;
    media_id: string;
    name: string;
    origin: string;
    path: string;
    size: number;
    type: FileTypes;
    assignable_to_face_type?: 'digital' | 'mixed';
    opportunities_arts_id?: number;
}

export const AVAILABILITY_DS = [
    {
        id: AvailabilityType.PARTIAL,
        name: 'partial.label',
        description: 'partial.availability',
    },
    {
        id: AvailabilityType.TOTAL,
        name: 'total.label',
        description: 'total.availability',
    },
];

export const GROUPED_FACES_CS: SelectorConfig = {
    fieldConfig: {
        value: 'value',
        labels: 'label',
    },
    dataSource: GROUPING_TYPES,
};
