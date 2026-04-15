/* eslint-disable @typescript-eslint/no-explicit-any */
import { User } from '@modules/admin/settings/users/users/users.model';

export interface ActionsLogsFilters {
    method?: string[];
    start?: string;
    end?: string;
    users?: number[];
}

export interface ExportMetadata {
    filters: {
        users?: number[];
        method?: string[];
        date?: string;
    };
}

export interface GroupRequestsByPlatforms {
    platform: string;
    total: number;
}

export interface GroupRequestsByUsers {
    user: any;
    total: number;
}

export interface GroupRequestsByUsersDays {
    users_id: number;
    days: string;
    total: number;
    user: UserLog;
}

export interface UserLog {
    avatar_url: string;
    email: string;
    id: number;
    last_login: string;
    last_password_change: string;
    lastname: string;
    name: string;
}

export interface GroupRequestsByResourcesUsers {
    user: User | string;
    resource: string;
    total: number;
}
