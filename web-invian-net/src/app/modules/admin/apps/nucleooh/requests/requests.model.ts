/* eslint-disable @typescript-eslint/no-explicit-any */
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { ReportTemplate } from '@modules/admin/settings/general/templates/templates.models';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { Person, PersonBy } from '@shared/models/profile.models';

export interface Request {
    id: number;
    name: string;
    description?: string;
    type: RequestType;
    start_date: string;
    finish_date: string;
    amount?: number;
    status: ProcessStatus;
    advertisers_id: number;
    advertiser?: Advertiser;
    campaigns_id_ref?: number;
    generated?: Person;
    observation?: string;
    expired_at: string | null;
    created_at: string;
    updated_at: string;
    loading?: boolean;
    arts?: number;
    faces?: number;
    verified: Person;
    converted: Person;
    client?: Client;
    categories_id?: number;
}

export interface RequestArtTemporary {
    id: number;
    request?: Request;
    arts_temporary_id: number;
    status: ProcessStatus;
    name: string;
    path: string;
    type: FileTypes;
    size: number;
    duration: number;
    description: string | null;
    verified?: Person;
    replacement_of?: any;
    observation?: string;
    created_at?: string;
    updated_at?: string;
}

export interface AddTemporaryArtInput {
    arts_temporary_id: number;
    requests_id: number;
}

export interface RequestFace {
    id: number;
    status: string;
    observation: string | null;
    is_determinated: boolean;
    request: Request;
    impacts_per_day: number;
    guaranteed_reproductions: number;
    face: IFace;
    unit: IUnit;
    verified: boolean | null;
    created_at: string;
    updated_at: string;
}

export interface RequestsFaceArts {
    id: number;
    request_face: RequestFace;
    request_art: RequestArtTemporary;
    request: Request;
    verified: Person;
    created_at: string;
}

export interface RequestDistribution {
    id: number;
    unit: IUnit;
    face: IFace;
    arts?: RequestDistributedArt[];
}

export interface RequestDistributedArt {
    id: number;
    request_art: RequestArtTemporary;
}

export enum RequestType {
    APPROVAL_ART = 'approval_art',
    APPROVAL_CAMPAIGN = 'approval_campaign',
    QUOTE = 'quote',
    BUSINESS_PROPOSAL = 'business_proposal',
}

export interface RequestsAddArtBody {
    request_units_faces_id: number;
    request_arts_id: number;
}

export interface DistributionCriteriaAddArtsRequests {
    requests_arts_id?: number;
    requests_id?: number;
    new_requests_arts_id?: number;
    cities?: number[];
    faces_element_types?: number[];
    unit_types?: number[];
}

export interface RequestReport {
    id: number;
    temporary_id?: number;
    type?: string;
    name?: string;
    status?: string;
    url?: string;
    size?: number;
    is_published?: boolean;
    units_faces_ref?: number;
    generated?: PersonBy;
    verified?: PersonBy;
    request: Request;
    template?: ReportTemplate;
    campaign?: Campaign;
    advertiser?: Advertiser;
    service?: Service;
    created_by: Person;
    created_at: string;
    updated_at: string;
}

export interface DistributionTypeAddFacesRequest {
    requests_id: number;
    length: number;
    types_units_id?: number;
    cities_id?: number;
    measures_types_id?: number;
    tags_id?: number;
    element_type?: string;
    availability_type: AvailabilityType;
    face_element_type?: string;
    units_types_id?: number;
}

export interface RequestSettings {
    mode: 'create' | 'update';
    editable: {
        basicInformation: boolean;
        faces: boolean;
        arts: boolean;
        distribution: boolean;
        reports: boolean;
    };
    fullfilled: {
        basicInformation: any;
        faces: number;
        arts: number;
        distribution: boolean;
        reports: number;
        notifications: number;
    };
}

export interface RequestChartData {
    status: string;
    total: number;
}
