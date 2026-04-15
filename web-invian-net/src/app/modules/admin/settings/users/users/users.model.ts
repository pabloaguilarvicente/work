export interface User {
    id: number;
    name: string;
    lastname: string;
    gender: string;
    email: string;
    birthdate: string;
    avatar_url: string;
    phone?: string;
    description?: string;
    user?: IUser;
    job_title?: string;
}

interface IUser {
    id: number;
    enabled?: boolean;
    verified?: boolean;
    refresh_data?: boolean;
    reload_password?: boolean;
}

export interface UserRequest {
    name?: string;
    lastname?: string;
    gender?: string;
    email?: string;
    birthdate?: string;
    phone?: string;
    description?: string;
    create_user?: boolean;
    notify_user?: boolean;
    redirect?: string;
    job?: string;
}
