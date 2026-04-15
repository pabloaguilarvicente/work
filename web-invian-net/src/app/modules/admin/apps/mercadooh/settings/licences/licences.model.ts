import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

interface Cost {
    per_day: number;
    per_impressions: number;
    per_reproductions: number;
    installation?: number;
}

interface AspectRatio {
    id?: number;
    width?: number;
    height?: number;
    orientation?: string;
}

interface Options {
    impacts_per_day: number;
    minimum_purchase: number;
    guaranteed_reproductions: number;
    duration_in_seconds: number;
    total_faces: number;
}

interface UnitType {
    id: number;
    name: string;
    image_url: string;
}

interface Route {
    id?: number;
    position: number;
    name: string;
}

export interface MercadoohLicence {
    id: number;
    enabled: boolean;
    visible: boolean;
    name: string;
    address: string;
    costs: Cost;
    price: Cost;
    options: Options;
    aspect_ratio: AspectRatio;
    unit_type: UnitType;
    face: IFace;
    unit: IUnit;
    schedule: Schedule;
    city: City;
    route: Route;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface MercadoohCampaignLicence {
    id: number;
    amount: number;
    licence: MercadoohLicence;
    campaign: Campaign;
}

export interface UnassignedFace {
    unit_types_id: number;
    aspect_ratios_id: number;
    schedules_id: number;
    options: Options;
    costs: Cost;
    tags: number[];
    units_faces_id: number;
}
