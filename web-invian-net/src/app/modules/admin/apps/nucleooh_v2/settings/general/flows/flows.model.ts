export interface Flows {
    id: number;
    name: string;
    description: string | null;
    color: string;
    user_category?: UserCategory | null;
    approval_type?: FlowApprovalType | null;
    options?: {
        notifications_categories: number[] | null;
        notify_creator: boolean;
        approve_by_creator: boolean;
    };
}

export enum FlowApprovalType {
    APPROVAL_ART = 'art_approval',
}

interface UserCategory {
    id: number;
    name: string;
    description: string | null;
}

export type FlowsRequest = Partial<Omit<Flows, 'user_category'>> & {
    user_category_id?: number | null;
};
