export interface IncidenceNotification {
    id: number;
    reference_id: number;
    digital: number[];
    static: number[];
    mixed: number[];
    created_at: string;
    updated_at: string;
}
