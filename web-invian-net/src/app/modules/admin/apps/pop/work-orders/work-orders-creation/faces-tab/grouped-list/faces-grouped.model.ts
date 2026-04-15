export interface FacesGrouped {
    id: number | string;
    name: string;
    parent?: Parent;
    faces: Grouped;
    licences: Grouped;
}

interface Parent {
    id: number;
    name: string;
}

interface Grouped {
    total: number;
    distribution: number;
}
