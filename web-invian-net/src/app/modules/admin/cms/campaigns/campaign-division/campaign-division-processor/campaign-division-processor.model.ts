/* eslint-disable @typescript-eslint/no-explicit-any */
export interface CampaignProcessGroup {
    campaign_id: number;
    processGroups: ProcessGroup[];
}

export interface ProcessGroup {
    category: 'campaign' | 'distributions' | 'arts' | 'faces' | 'reports';
    type: 'update' | 'delete' | 'create';
    status: 'pending' | 'success' | 'error';
    process: Process[];
}

export interface Process {
    reference?: any;
    status: 'pending' | 'success' | 'error';
    result: any;
}
