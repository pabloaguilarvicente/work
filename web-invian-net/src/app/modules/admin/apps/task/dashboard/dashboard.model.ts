import { DateRange } from '@invian/pipes/dates/dates.models';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { SimpleModel } from '@shared/models/simple.model';

export interface DashboardFilters {
    selectedTab: TaskDashboardTabs;
    params: DashboardFiltersParams;
}

export type TaskDashboardTabs =
    | 'overview'
    | 'work_orders'
    | 'tasks'
    | 'activities'
    | 'faces_units'
    | 'users'
    | 'users_groups'
    | 'breaks'
    | 'materials';

export interface DashboardFiltersParams {
    type_licences: string | null;
    unit_types: number | null;
    ranges: DateRange<string>;
    contains?: {
        text: string | null;
    };
}

export interface DashboardActivities {
    id: number;
    name: string;
    type: string;
    description: null;
    total_licences: number;
    total_orders: number;
    total_tasks: number;
    total_activities: number;
    second_duration_total: string;
    second_duration_average: number;
}

export interface DashboardBreaks {
    id: number;
    name: string;
    date_at: string;
    time: string;
    total: number;
    duration_breaks: string;
    total_breaks: number;
    total_orders: number;
}

export interface DashboardLicences {
    id: number;
    city: City;
    face: Face;
    unit: IUnit;
    second_duration_average: number;
    second_duration_total: string;
    total_activities: number;
    total_orders: number;
    total_tasks: number;
}

export interface DashboardMaterials {
    id: number;
    name: string;
    category: SimpleModel;
    total: number;
    percent: number;
}

export interface DashboardTasks {
    id: number;
    name: string;
    description: string;
    category: SimpleModel;
    total_tasks: number;
    total_licences: number;
    total_orders: number;
    total_activities: number;
    second_duration_total: number;
    second_duration_average: number;
}

export interface DashboardGroupUsers {
    id: number;
    name: string;
    description: null;
    total_users: number;
    total_licences: number;
    total_tasks: number;
    total_activities: number;
    total_orders: number;
    second_duration_total: string;
    second_duration_average: number;
}

export interface DashboardUsers {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string;
    total_licences: number;
    total_orders: number;
    total_tasks: number;
    total_activities: number;
}
