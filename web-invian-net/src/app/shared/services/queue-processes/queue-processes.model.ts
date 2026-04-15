import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';

export interface QueueProcesses {
    id: number;
    resource: string;
    status: ProcessStatus;
    retries: number;
    notifiable: boolean;
    notified_at: string | null;
    data: Data;
    result: QueueProcessesResult | null;
    user: User;
    client: Client;
    created_at: string;
    updated_at: string;
}

interface Data {
    hash: string;
    lang: string;
    actions: string[];
    template: string;
    directory: string;
    is_notifiable: boolean;
    allow_past_dates: boolean;
    board_service_id: number | null;
    replicate_to_board: boolean;
}

interface QueueProcessesResult {
    actions?: Actions;
    message: string;
    url?: string;
}

interface Actions {
    arts: number;
    faces: number;
    campaigns: number;
}

interface User {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string;
    email: string;
}

export interface Client {
    id: number;
    name: string;
    business_name: string;
    logo_url: string;
    icon_url: string;
}
