import { Person } from '@shared/models/profile.models';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface WorkOrdersActivity {
    id: number;
    value: any;
    description: string | null;
    status: string;
    task_activity_id: number;
    position: number;
    reference: Reference | null;
    activity: Activity;
    task: Task;
    order: Order;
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
}

interface Activity {
    id: number;
    name: string;
    cost: string;
    description: string | null;
    type: any;
    options: any[];
    enabled: boolean;
    visible: boolean;
    required: boolean;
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

interface Face {
    id: number;
    illuminated: boolean;
    image_url: string | null;
    type_element: string;
    rating: string;
    description: string | null;
    type: City;
}

interface Order {
    id: number;
    code: string;
    type: string;
    priority: string;
    image_url: null;
    status: string;
    category: City;
}

interface Reference {
    art_id: number;
    art_name: string;
    art_path: string;
    campaign_id: number;
    advertiser_id: number;
    campaign_name: string;
    advertiser_name: string;
}

interface Serie {
    id: number;
    name: string;
    prefix: string;
}

interface Task {
    id: number;
    name: string;
    description: string | null;
    favorite: boolean;
    category: Category;
}

interface Unit {
    id: number;
    name: string;
    address: string;
    coordinates: string;
    type_element: string;
    type: City;
}
