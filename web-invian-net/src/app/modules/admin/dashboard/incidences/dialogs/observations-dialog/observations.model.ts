import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { PersonBy } from '@shared/models/profile.models';

export interface IncidenceObservation {
    id: number;
    description: string | null;
    path: string | null;
    type: string | null;
    incidence: Incidence;
    unit: Unit;
    face: Face | null;
    created: DateByPerson;
}

export interface Incidence {
    id: number;
    image_url: string | null;
    status: string;
    finalized_path: string | null;
    captured: PersonBy;
    finalized: PersonBy | null;
    diagnosed: PersonBy | null;
}

interface Unit {
    id: number;
    name: string;
    type_element: string;
    description: string;
    coordinates: string;
    type: UnitType;
}

interface Face {
    id: number;
    description: string | null;
    type_element: string;
    type: FaceType;
}

interface DateByPerson {
    at: string;
    by: Person | null;
}

interface Person {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    persons_id: number;
}
