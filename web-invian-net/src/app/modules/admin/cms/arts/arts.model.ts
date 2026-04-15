/* eslint-disable @typescript-eslint/no-explicit-any */
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Client } from '@modules/pages/organization/organization.models';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';

export interface Art {
    id: number;
    name: string;
    description: string | null;
    media_id?: string;
    path?: string;
    type: FileTypes;
    size?: number;
    origin?: Origin;
    duration?: number;
    total?: number;
    campaigns?: number;
    campaign?: Campaign | null;
    responsable?: Responsable | null;
    advertiser?: Advertiser | null;
    operation?: Operation | null;
    created_at?: string;
    updated_at?: string;
    created_by?: number;
    updated_by?: number;
}

export interface PreviewArt {
    id: number;
    path: string;
    name: string;
    type: FileTypes;
    size: number;
    duration: number;
    media_id: string;
    _previewPath: string;
    _previewType: string;
    _previewParentId: number;
}

export interface ChildrenArt {
    art: Art;
    created_at: string;
    id: number;
    parent: Art;
    position: number;
    updated_at: string;
}

export interface ChildrenTemporaryArt {
    art_temporary: Art;
    created_at: string;
    id: number;
    parent_temporary: Art;
    position: number;
    updated_at: string;
    client: Client;
}

export function isChildrenArt(obj: any): obj is ChildrenArt {
    return obj && 'art' in obj && 'parent' in obj;
}

export function isChildrenTemporaryArt(obj: any): obj is ChildrenTemporaryArt {
    return obj && 'art_temporary' in obj && 'parent_temporary' in obj;
}

export interface Operation {
    id: number;
    name: string;
    description: string;
}

export interface Responsable {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string;
    email: string;
}

export interface ArtFilters {
    assigned?: boolean;
    ranges?: DateRange<string>;
}

export interface GroupedArtTemporaryInput {
    parent_arts_temporary_id: number;
    arts_temporary_id: number;
    position?: number;
}

export interface GroupedArtInput {
    parent_arts_id: number;
    arts_id: number;
    position?: number;
}
