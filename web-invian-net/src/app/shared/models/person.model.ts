export interface Person {
    id: number;
    name: string;
    lastname: string;
    fullname: string;
    gender: string;
    email: string;
    phone: string | null;
    avatar_url: string;
    birthdate: string | null;
    visible: boolean;
    user: User;
    created_at: string;
    updated_at: string;
}

export interface User {
    id: number;
    reload_password: boolean;
    refresh_data: boolean;
    verified: boolean;
    enabled: boolean;
}
