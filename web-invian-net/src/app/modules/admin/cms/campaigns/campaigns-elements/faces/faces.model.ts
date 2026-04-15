import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Operation } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { Person } from '@shared/models/profile.models';
import { QueryParams } from '@shared/models/query-params';
import { BasicSelector, SimpleModel } from '@shared/models/simple.model';

export const defaultFacesFilters: FilterColumns[] = [
    {
        type: 'fast',
        filter: 'element_types',
        label: 'element_type.label',
        cleanable: true,
        multiple: false,
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'static',
                name: 'static.label',
            },
            {
                key: 'digital',
                name: 'digital.label',
            },
        ],
    },
    {
        type: 'fast',
        filter: 'unit_types',
        label: 'unit_type.label',
        cleanable: true,
        multiple: false,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
    {
        type: 'fast',
        filter: 'cities',
        label: 'city.label',
        cleanable: true,
        multiple: false,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/cities',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
    {
        type: 'fast',
        filter: 'face_types',
        label: 'face_type.label',
        cleanable: true,
        multiple: true,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/faces/types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
];

// Interfaces for the tab "Faces" in the campaign details
export enum FaceSaleType {
    SECONDS = 'seconds',
    SLOT = 'slots',
    IMPRESSION = 'impacts',
    REPRODUCTION = 'reproductions',
    SCREEN_PERCENTAGE = 'percentage',
    PRICE = 'price',
}

export const FaceSaleTypeDictionary: Record<string, string> = {
    [FaceSaleType.IMPRESSION]: 'impacts_per_day',
    [FaceSaleType.REPRODUCTION]: 'guaranteed_reproductions',
    [FaceSaleType.PRICE]: 'price',
    [FaceSaleType.SCREEN_PERCENTAGE]: 'screen_percentage',
    [FaceSaleType.SLOT]: 'slots',
};

export interface CampaignFace {
    advertiser: Advertiser;
    collisions: number[];
    campaign: Campaign;
    city: City;
    created_at?: string;
    face: IFace;
    id: number;
    operation?: Operation;
    responsable?: Person;
    state?: State;
    unit: IUnit;
    distribution: DistributionType;
}

export interface CampaignFaceQuickActionsResponse extends CampaignFace {
    available: boolean;
}

export interface CampaignFaceSettings {
    editable: boolean;
    selectable_faces: string;
    unassigned_faces?: number;
    availability_type?: AvailabilityType;
    face_distribution_type?: 'automatic' | 'manual';
    sale_type?: FaceSaleType;
}

export interface InputAddFaceToCampaign {
    campaigns_id: number;
    units_faces_id: number;
    distribution_types_id: number;
}

export enum FaceGroupingType {
    FACE = 'faces',
    ELEMENT_TYPE = 'element_types',
    UNIT_TYPE = 'unit_types',
    CITY = 'cities',
    MEASURE = 'measure_types',
    TAG = 'tags',
    ROUTE = 'routes',
}

export const GROUPING_TYPES: BasicSelector[] = [
    {
        label: 'distribution.type.face',
        value: FaceGroupingType.FACE,
    },
    {
        label: 'distribution.type.element_type',
        value: FaceGroupingType.ELEMENT_TYPE,
    },
    {
        label: 'distribution.type.unit_type',
        value: FaceGroupingType.UNIT_TYPE,
    },
    {
        label: 'distribution.type.city',
        value: FaceGroupingType.CITY,
    },
    {
        label: 'distribution.type.dimension',
        value: FaceGroupingType.MEASURE,
    },
    {
        label: 'distribution.type.tag',
        value: FaceGroupingType.TAG,
    },
    {
        label: 'distribution.type.route',
        value: FaceGroupingType.ROUTE,
    },
];

export const GROUPED_FACES_CS: SelectorConfig = {
    fieldConfig: {
        value: 'value',
        labels: 'label',
    },
    dataSource: GROUPING_TYPES,
};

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

export const AVAILABILITY_CS: SelectorConfig = {
    fieldConfig: {
        value: 'id',
        labels: 'name',
        captions: 'description',
        settings: {
            showCaptionSelection: false,
        },
    },
    dataSource: AVAILABILITY_DS,
};

export enum FaceDistributionType {
    AUTOMATIC = 'automatic',
    MANUAL = 'manual',
}

export const FACE_DISTRIBUTION_TYPES_DS = [
    {
        id: FaceDistributionType.AUTOMATIC,
        name: 'automatic.label',
    },
    {
        id: FaceDistributionType.MANUAL,
        name: 'manual.label',
    },
];

export const FACE_DISTRIBUTION_TYPES_CS: SelectorConfig = {
    fieldConfig: {
        value: 'id',
        labels: 'name',
    },
    dataSource: FACE_DISTRIBUTION_TYPES_DS,
};

export interface FaceGroupingTypeInput extends QueryParams {
    campaign?: number;
    grouped_by: FaceGroupingType;
    requests_id?: number;
    opportunity_id?: number;
    assigned_campaign?: boolean;
    service?: string;
}

export interface GroupedFaces {
    id: number | string;
    name: string;
    total: number;
    availables: number;
    partially_availables: number;
    percentage?: number;
    parent?: SimpleModel;
    licences?: GroupedFacesLicences;
}

interface GroupedFacesLicences {
    available: number;
    partially_availables: number;
    total: number;
}

export interface BulkUpdateFacesDistributionType {
    campaigns_faces: number[];
    distribution_types_id: number;
}

export interface AddGroupedFacesInput {
    campaign?: number;
    campaigns_id?: number; // deprecated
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
