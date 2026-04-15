import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Diagnostic } from '@modules/admin/settings/general/diagnostics/diagnostics.model';
import { IncidenceCategory } from '@modules/admin/settings/general/incidence-categories/incidence-categories.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { DateBy, Person } from '@shared/models/profile.models';

export interface Incidence {
    id: number;
    type: IncidencesTypes;
    status: ProcessStatus;
    image_url: string | null;
    work_orders_id: number | null;
    duration: string | null;
    captured: DateBy;
    diagnosed: DateDiagnosedBy | null;
    finalized: DateFinalizedBy | null;
    duration_finalized: string | null;
    distance: number;
    unit: Unit;
    face: Face | null;
    type_face: FaceType | null;
    type_unit: Pick<UnitType, 'id' | 'name'>;
    diagnostic: Pick<Diagnostic, 'id' | 'name' | 'description' | 'indicator' | 'type'> | null;
    service: Pick<Service, 'id' | 'name' | 'abbr' | 'description'>;
    city: Pick<City, 'id' | 'name'>;
    client: Pick<Client, 'id' | 'name' | 'business_name'>;
    category: IncidenceCategory;
}

export interface DateDiagnosedBy {
    at: string | null;
    by: Person;
}

export interface DateFinalizedBy {
    at: string | null;
    by: Person | null;
    path: string | null;
}

interface Unit {
    id: number;
    name: string;
    description: string | null;
    type_element: string;
    location: string;
    address: string;
    coordinates: number[];
}

interface Face {
    id: number;
    type_element: string;
    image_url: string | null;
}

export interface DiagnosticRequest {
    diagnostic_id: number;
    finalize: boolean;
}

export interface ConvertToWorkOrderRequest {
    series_id: number;
    categories_id: number;
    incidences_id: number;
    group?: number;
    users?: {
        groups_users_id: number;
        manager: boolean;
    }[];
}

export interface WorkOrderUser {
    groups_users_id: number;
    is_manager: boolean;
    work_orders_id?: number;
}

export interface IncidenceRequest {
    type: IncidencesTypes;
    units_id: number;
    captured_at: string;
    image_url?: string;
    categories_id: number;
}

export interface IncidenceSummary {
    total: number;
    pending: number;
    finalized: number;
    scalated: number;
    impact_kpi: number;
    not_impact_kpi: number;
    diagnosed: number;
    not_diagnosed: number;
    manual: number;
    automatic: number;
}

export interface UserWithResponseTime extends Person {
    seconds: number;
}

export type IncidencesTypes =
    | 'connection_network'
    | 'connection_cms'
    | 'connection_pc'
    | 'black_list'
    | 'white_list'
    | 'manual'
    | 'screen'
    | 'schedule'
    | 'camera';

export interface DiagnosedIncidences {
    id: number | null;
    type: string;
    status: ProcessStatus;
}

export interface IncidenceSummaryByDay {
    date: string;
    start: string;
    end: string;
    pending: number;
    finalized: number;
    total: number;
}

export interface IncidenceTypeDecorator {
    label: string;
    icon: string;
}

export const incidencesTypeData: Record<IncidencesTypes | string, IncidenceTypeDecorator> = {
    connection_network: {
        label: 'incidences.connection_network',
        icon: 'mat_outline:wifi',
    },
    connection_cms: {
        label: 'incidences.connection_cms',
        icon: 'mat_outline:cast_connected',
    },
    connection_pc: {
        label: 'incidences.connection_pc',
        icon: 'heroicons_outline:computer-desktop',
    },
    black_list: {
        label: 'incidences.black_list',
        icon: 'mat_outline:chat_bubble',
    },
    white_list: {
        label: 'incidences.white_list',
        icon: 'mat_outline:chat_bubble_outline',
    },
    manual: {
        label: 'incidences.manual',
        icon: 'mat_outline:back_hand',
    },
    screen: {
        label: 'incidences.screen',
        icon: 'feather:airplay',
    },
    schedule: {
        label: 'incidences.schedule',
        icon: 'mat_outline:schedule',
    },
    camera: {
        label: 'incidences.camera',
        icon: 'mat_outline:video_camera_back',
    },
};
