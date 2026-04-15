/* eslint-disable @typescript-eslint/no-explicit-any */
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { State } from '@modules/admin/settings/general/states/state.model';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { SimpleModel } from '@shared/models/simple.model';

export interface Routes extends SimpleModel {
    id: number;
    name: string;
    description: string;
    enabled: boolean;
    type: 'units' | 'faces';
    total: Total;
    category: any;
    created_at: string;
    updated_at: string;
}

export interface Total {
    faces: number;
    units: number;
    units_without_coordinates: number;
}

export interface Category {
    id: number;
    name: string;
    description: string | null;
}
export interface AddRouteFaceInput {
    routes_id: number;
    units_faces_id: number;
    deprecated?: boolean;
}

export interface AddRouteUnitInput {
    routes_id: number;
    units_id: number;
}

export interface RouteFace {
    id: number;
    index: number;
    position: number;
    route: Routes;
    state: State;
    unit: IUnit;
    face: Face;
    type_face: FaceType;
    type_unit: UnitType;
    city: City;
    created_at: string;
    updated_at: string;
}

export interface RouteUnit {
    id: number;
    index: number;
    position: number;
    route: Routes;
    unit: IUnit;
    created_at: string;
    updated_at: string;
    updated_by?: number;
    created_by?: number;
}

export interface Services {
    board: boolean;
}
