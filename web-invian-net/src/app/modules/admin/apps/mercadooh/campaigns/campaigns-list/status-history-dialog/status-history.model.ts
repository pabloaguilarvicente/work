export interface StatusHistory {
    id: number;
    initial_status: string;
    final_status: string;
    initial_at: string;
    final_at: string;
    duration: number;
    updated: Updated;
}

export interface Updated {
    at: string;
    id?: number;
    name?: string;
    lastname?: string;
    avatar_url?: string;
}
