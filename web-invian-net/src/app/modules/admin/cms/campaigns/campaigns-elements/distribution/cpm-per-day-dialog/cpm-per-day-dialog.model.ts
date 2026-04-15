import { OpportunityFacesWithArts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { CampaignFacesWithArts } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';

export interface DatesPerArt {
    added: string[];
    removed: string[];
    remaining: string[];
}

export interface BarData {
    available: number;
    occupied: number;
    error: number;
    required: number;
}

export type RequiredValuePerDate = Record<string, Record<string, number>>;
export type RequiredValuePerDateChange = Record<
    string,
    Record<
        string,
        {
            original: number;
            current: number;
        }
    >
>;

export interface CpmPerDayDialogData {
    distribution: CampaignFacesWithArts | OpportunityFacesWithArts;
    start_date: string;
    finish_date: string;
    saleType: FaceSaleType;
    requiredValue: number;
    customDuration?: number;
    customDurationPerArt?: Record<number, number>;
}

export interface SeriesBarData {
    requested: number[];
    past: number[];
    current: number[];
    occupied: number[];
    error: number[];
    empty: number[];
}
