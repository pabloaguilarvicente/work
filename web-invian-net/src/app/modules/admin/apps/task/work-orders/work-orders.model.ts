import { WorkOrdersActivity } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.model';
import { Person } from '@shared/models/profile.models';

export interface RoutesTask {
    id: number;
    name: string;
    total: number;
    selected: boolean;
}

export interface CampaignsTask {
    id: number;
    name: string;
    total: number;
    selected: boolean;
}

export interface WorkOrder {
    id: number;
    code: string;
    type: string;
    priority: string;
    groups: number[];
    image_url: string | null;
    status: string;
    coordinates: null;
    description: null;
    start_date: string;
    licences_id: number;
    incidence: null;
    routes: Route[] | null;
    manager_id: number;
    unit: Unit;
    face: Face | null;
    city: City;
    generated: Person;
    started: Person | null;
    canceled: Person | null;
    finalized: Person | null;
    category: Category;
    serie: Serie;
    duration_canceled: null;
    duration_finalized: string | null;
    created_at: string;
    updated_at: string;
    activities?: WorkOrdersActivity[];
}

interface Route {
    id: number;
    name: string;
    description: string | null;
    position: number;
}

interface Unit {
    id: number;
    name: string;
    address: string;
    coordinates: number[];
    distance: number;
    type_element: string;
    type: UnitType;
}

interface UnitType {
    id: number;
    name: string;
}

interface Face {
    id: number;
    illuminated: boolean;
    image_url: string | null;
    type_element: string;
    rating: string;
    description: string | null;
    type: FaceType;
}

interface FaceType {
    id: number;
    name: string;
}

interface Category {
    id: number;
    name: string;
    description: string | null;
}

interface City {
    id: number;
    name: string;
}

interface Serie {
    id: number;
    name: string;
    prefix: string;
}
