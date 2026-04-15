import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { Client } from '@modules/pages/organization/organization.models';
import { CameraDetail } from '@shared/models/camera.model';

interface RevisionSummary {
    ok_total: number;
    errors_total: number;
}

interface LatestCameraRevision {
    updated_at: Date;
    status: string;
}

interface Route {
    id: number;
    position: number;
    name: string;
}

export interface LiveLicence {
    id: number;
    url: string;
    viia_url?: string;
    streaming_url?: string;
    enabled: boolean;
    visible: boolean;
    revision_summary: RevisionSummary;
    client: Client;
    latest_camera_revision: LatestCameraRevision;
    camera?: CameraDetail;
    unit: IUnit;
    city: City;
    route: Route;
    created_at: string;
    updated_at: string;
    loading?: boolean;
}

export interface LiveLicenceRequest {
    viia_url?: string;
    units_faces_id?: number;
}
