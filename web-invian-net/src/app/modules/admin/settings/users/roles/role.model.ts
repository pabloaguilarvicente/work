export interface Role {
    id: number;
    name: string;
    users: number;
    description: string;
    enabled: boolean;
    locked: boolean;
    created_at: string;
    updated_at: string;
}

export interface RolesNavigation {
    id: number;
    name: string;
    translate: string;
    parent_id: number | null;
    type: string;
    icon: string | null;
    allowed_actions: string[];
    role_navigation: RoleNavigation | null;
    position: number;
    platform: string;
    url: string | null;
    created_at: string;
    updated_at: string;
}

export interface RoleNavigation {
    id: number;
    selected_actions: string[];
}

export interface RoleNavigatonRequest {
    selected_actions: string[];
    roles_id?: number;
    navigations_id?: number;
}
