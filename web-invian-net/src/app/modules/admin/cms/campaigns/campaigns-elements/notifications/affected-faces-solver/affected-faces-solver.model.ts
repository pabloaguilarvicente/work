export interface AffectedFacesSolver {
    id: number;
    campaign: Campaign;
    face: null;
    unit: null;
    replaced_face: ReplacedFace;
    replaced_unit: ReplacedUnit;
    advertiser: Advertiser;
    affected: User;
    replaced: User;
    created_at: string;
}

export interface Advertiser {
    id: number;
    name: string;
    business_name: string;
    tin: string;
    is_agency: boolean;
    logo_url: string;
    icon_url: string;
    color: Color;
}

export interface Color {
    primary_bg: string;
    primary_text: string;
    secondary_bg: string;
    secondary_text: string;
}

export interface User {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    at: string;
}

export interface Campaign {
    id: number;
    status: string;
    name: string;
    description: null;
    start_date: Date;
    finish_date: Date;
}

export interface ReplacedFace {
    id: number;
    campaigns_units_faces_id: number;
    image_url: null | string;
    type_element: string;
    description: null;
    type: Type;
    measure: Measure;
}

export interface Measure {
    id: number;
    width: number;
    height: number;
    unit: string;
    aspect_ratio: string;
    area: number;
}

export interface Type {
    id: number;
    name: string;
}

export interface ReplacedUnit {
    id: number;
    name: string;
    address: string;
    coordinates: number[];
    type: Type;
    city: Type;
}

export interface AffectedFacesPayload {
    affected_campaigns_faces_id: number;
    replacement_rules?: AffectedFaceReplacementRule[];
    units_faces_id?: number;
}

export enum AffectedFaceReplacementRule {
    FACE_TYPE = 'face_type',
    UNIT_TYPE = 'unit_type',
    CITY = 'city',
    ASPECT_RATIO = 'aspect_ratio',
    AREA = 'area',
}
