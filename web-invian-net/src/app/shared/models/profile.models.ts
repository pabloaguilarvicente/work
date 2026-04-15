import { Role } from '@modules/admin/settings/users/roles/role.model';
import { Client } from '@modules/pages/organization/organization.models';
import { PersonSettings } from '@modules/pages/profile/appearance/person-settings.model';
import { NucleoohClient } from '@shared/models/nucleooh-profile.model';

export interface Profile {
    id: number;
    reload_password: boolean;
    level?: number;
    refresh_data?: boolean;
    last_login?: string;
    is_verified?: boolean;
    roles: Role[];
    categories: Category[];
    person: Person;
    setting?: PersonSettings;
    client?: Client;
    clients?: NucleoohClient[];
}

export interface Person {
    id: number;
    name: string;
    lastname: string;
    gender?: string;
    email: string;
    birthdate?: string;
    phone?: string | null;
    avatar_url: string;
    at?: string;
    // Its used on opportunity interface.
    users_id?: number;
}

export interface PersonBy {
    at: string;
    by: number;
}

export interface DateBy {
    at: string;
    by: Pick<Person, 'id' | 'name' | 'lastname' | 'email' | 'avatar_url'>;
}

export interface PersonByFlatted {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
    at: string;
}

interface Category {
    id: number;
    name: string;
    description: string | null;
}
