import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Camera, FaceCamera } from '@shared/models/camera.model';
import { MinMax } from '@shared/models/simple.model';

export interface Face {
    id: number;
    illuminated?: boolean;
    image_url?: string;
    type_element?: 'static' | 'digital' | 'mixed';
    rating?: number;
    enabled?: boolean;
    address?: string;
    description?: string;
    service?: ServiceApp;
    type_face?: Omit<FaceType, 'description'>;
    type_measure?: Measure;
    unit?: Unit;
    city?: City;
    state?: State;
    type_unit?: UnitType;
    route?: Routes;
    created_at?: string;
    created_by?: number;
    updated_at?: string;
    updated_by?: number;
    camera?: Camera;
    assignmentId?: number;
    setting?: FaceSettings;
    client?: Client;
}

/**
 * @remarks This interface is scheduled for replacement by a new interface in the near future.
 * @see Face
 */
export interface IFace extends Omit<Face, 'type_face' | 'type_measure'> {
    type: Omit<FaceType, 'description'>;
    measure: Pick<Measure, 'id' | 'width' | 'height' | 'unit'>;
    setting: FaceSettings;
    has_arts_assigned?: boolean;
}

export type ServiceApp = Record<string, number>;

export interface FaceResponseDialog {
    face: Face;
    faceCamera?: FaceCamera;
}

export interface Detail {
    id: number;
    model: string;
    resolution: number[];
}

export interface FaceAvailability {
    date: string;
    total_seconds: number;
    available_seconds: number;
    available: boolean;
    units_faces_id: number;
    updated_at: string;
}

export interface FaceConfigurationSummary {
    price: MinMax;
    impacts: MinMax;
    reproductions: MinMax;
}
