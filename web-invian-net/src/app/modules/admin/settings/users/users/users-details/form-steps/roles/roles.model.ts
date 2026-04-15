export interface PersonRole {
    id: number;
    enabled: boolean;
    locked: boolean;
    user: User;
    person: Person;
    role: Role;
    created_at: string;
    updated_at: string;
}

interface Person {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string;
    email: string;
}

interface Role {
    id: number;
    name: string;
    description: string;
    locked: boolean;
}

interface User {
    id: number;
    enabled: boolean;
}

export interface PersonRoleRequest {
    enabled?: boolean;
    roles_id?: number;
    users_id?: number;
}
