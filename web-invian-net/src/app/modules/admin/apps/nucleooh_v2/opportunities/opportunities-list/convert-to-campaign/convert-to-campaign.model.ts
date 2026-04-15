import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

export interface ConvertToCampaignFaceError {
    error: string;
    message: string;
    dates: ConvertToCampaignFaceAvailabilityError[];
    face: IFace;
    unit: IUnit;
    city: City;
}

export interface ConvertToCampaignFaceAvailabilityError {
    date: string;
    available_seconds: number;
    available: boolean;
    remaining_seconds: number;
}
