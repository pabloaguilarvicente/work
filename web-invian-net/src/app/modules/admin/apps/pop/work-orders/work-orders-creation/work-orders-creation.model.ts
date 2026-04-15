import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';

export type PopWORequest = BodyTypeSimple | BodyTypeRouteOrdered | BodyTypeGrouped;

interface BodyTypeSimple {
    campaigns_id: number;
    instructions: PopWORequestInstruction[];
    type: PopWORequestType.SIMPLE;
    start_type: PopWOStartType;
    start_date?: string;
    generated_at: string;
    campaigns_faces: number[];
    arts?: number[];
}

interface BodyTypeRouteOrdered {
    campaigns_id: number;
    instructions: PopWORequestInstruction[];
    type: PopWORequestType.ORDERED;
    start_type: PopWOStartType;
    start_date?: string;
    generated_at: string;
    routes: RouteOrdered[];
    arts?: number[];
}

export interface PopWORequestInstruction {
    id: number;
    is_required: boolean;
}

export enum PopWORequestType {
    SIMPLE = 'simple',
    ORDERED = 'ordered',
    GROUPED = 'grouped',
}

export enum PopWOStartType {
    first_publication = 'first_publication',
    campaign_end = 'campaign_end',
    campaign_mid_point = 'campaign_mid_point',
    user_specified_date = 'user_specified_date',
}

interface RouteOrdered extends GroupedElement {
    sort: BodyTypeRouteOrderedSort;
}

export enum BodyTypeRouteOrderedSort {
    ASC = 'asc',
    DESC = 'desc',
    RANDOM = 'random',
}

interface GroupedElement {
    id: number;
    length: number;
}

export const groupingTypeRequest: Record<string, string> = {
    [FaceGroupingType.ELEMENT_TYPE]: 'face_element_types',
    [FaceGroupingType.UNIT_TYPE]: 'units_types',
    [FaceGroupingType.CITY]: 'cities',
    [FaceGroupingType.MEASURE]: 'measures_types',
    [FaceGroupingType.TAG]: 'tags',
};

type BodyTypeGrouped =
    | BodyTypeGroupedByCity
    | BodyTypeGroupedByFaceElement
    | BodyTypeGroupedByUnit
    | BodyTypeGroupedByMeasure
    | BodyTypeGroupedByTag;

interface BodyTypeGroupedByCity extends BaseBodyTypeGrouped {
    cities: GroupedElement[];
}

interface BodyTypeGroupedByFaceElement extends BaseBodyTypeGrouped {
    face_element_types: FaceElementTypeGrouped[];
}

interface FaceElementTypeGrouped extends Pick<GroupedElement, 'length'> {
    id: FaceElementType;
}

enum FaceElementType {
    STATIC = 'static',
    DIGITAL = 'digital',
}

interface BodyTypeGroupedByUnit extends BaseBodyTypeGrouped {
    units_types: GroupedElement[];
}

interface BodyTypeGroupedByMeasure extends BaseBodyTypeGrouped {
    measures_types: GroupedElement[];
}

interface BodyTypeGroupedByTag extends BaseBodyTypeGrouped {
    tags: GroupedElement[];
}

interface BaseBodyTypeGrouped {
    campaigns_id: number;
    instructions: PopWORequestInstruction[];
    type: PopWORequestType.GROUPED;
    start_type: PopWOStartType;
    start_date?: string;
    generated_at: string;
    arts?: number[];
}

export interface PopWORoutesSelected {
    length: number;
    sort: BodyTypeRouteOrderedSort;
}
