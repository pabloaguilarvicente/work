import { User } from '@modules/admin/settings/users/users/users.model';
import { Person } from '@shared/models/profile.models';

export interface UsersGroups {
    id: number;
    name: string;
    description?: string;
    manager?: Person;
    enabled?: boolean;
    visible?: boolean;
    total?: number;
    created_at?: string;
    updated_at?: string;
    selected?: boolean;
}

export interface UsersGroupUser {
    id: number;
    is_manager?: boolean;
    enabled?: boolean;
    visible?: boolean;
    group?: UsersGroups;
    user?: Person;
    created_at?: string;
    updated_at?: string;
    selected?: boolean;
    manager?: boolean;
}

export interface Responsible extends User {
    group?: UsersGroups;
    manager?: boolean;
}
