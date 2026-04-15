import { City } from '@modules/admin/settings/general/cities/cities.model';
import { OperationType } from '@modules/admin/settings/general/operation-types/operation-types.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';

export interface LicenceCampaignSummary {
    id: number;
    enabled: boolean;
    visible: boolean;
    operation: Pick<OperationType, 'id' | 'name'>;
    available: number;
    advertiser: Advertiser;
    campaign: Campaign;
    art: Art;
    unit: Unit;
    city: Pick<City, 'id' | 'name'>;
    type_measure: Pick<Measure, 'id' | 'width' | 'height' | 'unit'>;
    type_unit: Pick<UnitType, 'id' | 'name'>;
    face: Face;
    type_face: Pick<FaceType, 'id' | 'name'>;
    route: Route;
    installation: Installation;
}

interface Advertiser {
    id: number;
    name: string;
    business_name: string;
    is_agency: boolean;
}

interface Campaign {
    id: number;
    campaign_id: number;
    name: string;
    image_url: string | null;
    amount: number;
    start_date: Date;
    finish_date: Date;
    licence: CampaignLicence;
    face: CampaignFace;
    art: CampaignArt;
}

interface CampaignLicence {
    id: number;
    is_determinate: boolean;
}

interface CampaignFace {
    id: number;
    is_determinate: boolean;
}

interface CampaignArt {
    id: number;
    name: string;
    description: string | null;
    path: string;
}

interface Art {
    id: number;
    image_url: string;
    status: string;
    received: Received;
}

interface Received {
    id: number | null;
    name: string | null;
    lastname: string | null;
    avatar_url: string | null;
    at: string;
}

interface Unit {
    id: number;
    name: string;
    type_element: string;
    address: string;
    coordinates: number[];
}

interface Face {
    id: number;
    type_element: string;
    image_url: string;
}

interface Route {
    id: number;
    name: string;
    position: number;
}

interface Installation {
    id: number;
    installed: Installed | null;
    verified: Verified | null;
    uninstalled: Uninstalled | null;
}

interface Installed {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    image_url: string;
    at: string;
}
interface Verified {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    image_url: string;
    at: string;
}
interface Uninstalled {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    image_url: string;
    at: string;
}

export interface StatusCount {
    installed: number | null;
    verified: number | null;
    uninstalled: number | null;
    total: number | null;
}

export type InstallationStatus = 'installed' | 'verified' | 'uninstalled';
