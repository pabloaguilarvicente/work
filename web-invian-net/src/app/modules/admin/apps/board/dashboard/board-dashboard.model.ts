export interface BoardOwners {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    summary: BoardOwnersSummary;
}

export interface BoardFacesCount {
    total: number;
    total_faces: number;
    total_amounts: number;
    operations: BoardFacesCountOperation[];
}

export interface BoardFacesCountOperation {
    id: number;
    name: string;
    faces: number;
    amounts: number;
}

export interface BoardAvailabilityStates {
    id: number;
    name: string;
    city: BoardAvailabilityStatesCity;
}

export interface BoardAvailabilityTypeUnits {
    available_units: number;
    total: number;
    type_unit: {
        id: number;
        name: string;
    };
}

export interface BoardAvailabilityStatesCity {
    id: number;
    name: string;
    availables: number;
    total: number;
}

export interface BoardOwnersSummary {
    campaigns: number;
    licences: number;
    units_faces: number;
    total_amount: number;
}
