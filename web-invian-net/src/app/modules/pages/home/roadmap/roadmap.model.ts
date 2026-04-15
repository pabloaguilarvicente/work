export interface RoadmapItem {
    id: number;
    description: string;
    version: string;
    environment?: string;
    status: RoadmapStatus;
    created_at: string;
}

export enum RoadmapStatus {
    'InProgress' = 'progress',
    'Finalized' = 'finalized',
    'Planned' = 'pending',
}
