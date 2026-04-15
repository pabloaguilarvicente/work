import { Art } from '@modules/admin/cms/arts/arts.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit, Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { Device } from '@shared/models/camera.model';
import { PersonBy } from '@shared/models/profile.models';

export interface CheckingLicence {
    id: number;
    latest_image: ProofImage;
    frequency_capture: number;
    enabled: boolean;
    visible: boolean;
    face: Face;
    unit: Unit;
    city: City;
    created_at: string;
}

export interface ProofImage {
    id: number;
    art: Art;
    path: string;
    size: number;
    captured_at: string;
    licence?: CheckingLicence;
    unit: IUnit;
    device: Device;
    city: City;
    captured: PersonBy;
    created_at: string;
    face: Face;
}

export interface CheckingProofLicence {
    id: number;
    images: number;
    latest_image: ProofImage;
    frequency_capture: number;
    enabled: boolean;
    visible: boolean;
    face: Face;
    unit: Unit;
    city: City;
    created_at: string;
}
