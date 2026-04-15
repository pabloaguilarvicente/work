export interface CustomReproductionPayload {
    campaigns_faces_arts_id: number;
    date_at: string;
    sale_value: number;
}

export interface CustomReproductions {
    id?: number;
    date_at: string;
    sale_value: number;
    campaigns_faces_arts_id: number;
}
