import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { ChildrenArt, Operation } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { Person } from '@shared/models/profile.models';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';

export interface CampaignArtRequest {
    arts_id: number;
    campaigns_id: number;
    generate_dates?: boolean;
    verify_campaigns_dates_conflict?: boolean;
    assign_faces?: boolean;
}

// Arts assigned to the campaign without dates
export interface CampaignArt {
    advertiser?: Advertiser;
    art: ArtDates;
    campaign?: Campaign;
    created_at?: string;
    face?: IFace;
    id: number;
    operation?: Operation;
    responsable?: Person;
    unit?: IUnit;
    duration?: number;
} // Arts assigned to the campaign with dates

export interface CampaignArtDates {
    finish_date: string;
    id: number;
    start_date: string;
    created_at: string;
    updated_at: string;
    art: ArtDates;
    campaign: Campaign;
    children?: ChildrenArt[];
}
export interface ArtDates {
    description: string | null;
    duration: number;
    id: number;
    media_id: string;
    name: string;
    origin: Origin;
    path: string;
    size: number;
    type: FileTypes;
    assignable_to_face_type?: 'digital' | 'mixed';
    campaigns_arts_id?: number;
    opportunities_arts_id?: number;
    aspect_ratio?: `${number}:${number}`;
}
