import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { ReportTemplate } from '@modules/admin/settings/general/templates/templates.models';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { NucleoohClient } from '@shared/models/nucleooh-profile.model';
import { Person, PersonByFlatted } from '@shared/models/profile.models';
import { SimpleModel } from '@shared/models/simple.model';

export interface NucleoohRequest {
    id: number;
    campaigns_id_ref: number;
    faces: number;
    arts: number;
    type: string;
    status: string;
    name: string;
    amount: number;
    description: string;
    observation: string;
    start_date: string;
    finish_date: string;
    expired_at: string;
    advertiser: Advertiser;
    client: NucleoohClient;
    generated: PersonByFlatted;
    verified: PersonByFlatted;
    converted: PersonByFlatted;
    category: SimpleModel;
    created_at: string;
    updated_at: string;
    loading?: boolean;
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
    client: NucleoohClient;
}
export interface NucleoohRequestArtTemporary {
    id: number;
    request?: NucleoohRequest;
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
    client?: NucleoohClient;
}

export interface RequestsFaceArts {
    id: number;
    request_face: RequestFace;
    request_art: NucleoohRequestArtTemporary;
    request: NucleoohRequest;
    verified: Person;
    created_at: string;
}

export interface RequestDistribution {
    id: number;
    unit: IUnit;
    face: IFace;
    client: NucleoohClient;
    arts?: RequestDistributedArt[];
}

export interface RequestDistributedArt {
    id: number;
    request_art: NucleoohRequestArtTemporary;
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
    generated?: Generated;
    verified?: Generated;
    request: NucleoohRequest;
    template?: ReportTemplate;
    campaign?: any;
    advertiser?: any;
    service?: any;
    created_by: Person;
    created_at: string;
    updated_at: string;
}

export interface Generated {
    at: string;
    by: number;
}
