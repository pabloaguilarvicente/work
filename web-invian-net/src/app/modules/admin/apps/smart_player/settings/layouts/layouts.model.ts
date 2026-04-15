export interface Layout {
    id: number;
    align: string;
    size: number;
    licences: number;
    art: Art;
    created_at: string;
    updated_at: string;
}

interface Art {
    id: number;
    origin: string;
    name: string;
    media_id: string;
    path: string;
    type: string;
    size: number;
    duration: number;
}

export interface LayoutRequest {
    arts_id?: number;
    align?: string;
    size?: number;
}
