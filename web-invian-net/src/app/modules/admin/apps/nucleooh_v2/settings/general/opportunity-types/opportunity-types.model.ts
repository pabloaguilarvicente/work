export interface OpportunityType {
    id: number;
    name: string;
    description: string | null;
    color: string | null;
    options: Options;
}

interface Options {
    notify: boolean;
    conversion_categories: number[];
    notifications_categories: OpportunityTypeOptionsNotifications;
    editors_categories: number[] | null;
    faces_lock_type: OpportunityLockedFaceType | null;
}

export enum OpportunityLockedFaceType {
    APPROVAL_FIRST = 'approval_first',
    RESERVATION_ORDER = 'reservation_order',
    PRIORITY_DEAL = 'priority_deal',
}

export interface OpportunityTypeOptionsNotifications {
    conversion_to_campaign: number[];
    new_opportunity: number[];
}
