export interface FaceTag {
    id: number;
    unit: Unit;
    face: Face;
    tag: Tag;
}

export interface Face {
    id: number;
    type_element: string;
    image_url: string;
    type: Tag;
}

export interface Tag {
    id: number;
    name: string;
    description: string | null;
}

export interface Unit {
    id: number;
    name: string;
    type_element: string;
    location: string;
    address: string;
    coordinates: number[];
    type: Tag;
}
