/* eslint-disable @typescript-eslint/no-explicit-any */
import { Activity } from '@modules/admin/apps/task/settings/general/general.model';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { User } from '@modules/admin/settings/users/users/users.model';
import { SimpleModel } from '@shared/models/simple.model';

export interface TaskActivitities {
    unit?: IUnit;
    order?: WorkOrders;
    orders?: WorkOrders[];
    manager?: User;
    city?: City;
    route?: RouteI;
    activities?: TaskActivitity[];
}
export interface TaskActivitity extends Activity {
    activity_id?: string;
    value?: any;
}

export interface RouteI extends SimpleModel {
    enabled?: boolean;
    total?: Total | number;
    type_measure?: Measure;
    illuminated?: boolean;
}

export interface Total {
    faces?: number;
    units?: number;
    units_without_coordinates?: number;
}

export interface WorkOrders extends SimpleModel {
    code?: string;
    status?: string;
    generated?: UserI;
    started?: UserI;
    finalized?: UserI;
    canceled?: UserI;
    priority?: string;
    series_id?: number;
    serie?: Serie;
    categories_id?: number;
    category?: SimpleModel;
    start_date?: string;
    start_time?: string;
    groups?: number[];
    routes?: number[];
    image_url?: string;
    file?: File;
    type?: any;
    unit?: IUnit;
    face?: IFace;
    position?: number;
    city?: City;
}

export interface UserI extends User {
    at?: string;
}

export interface Serie {
    id?: number;
    name?: string;
    prefix?: string;
}

export interface BreakUser {
    category: string;
    user: string;
    value: string;
    time: string;
    total: number;
}
