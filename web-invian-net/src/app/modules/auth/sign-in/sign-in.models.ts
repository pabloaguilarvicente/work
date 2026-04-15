export interface LoginData {
    email: string;
    password: string;
    remember_me: boolean;
}

export interface LoginResponse {
    expire: number;
    token: string;
}

export type PlatformRole = 'media_owner' | 'advertiser';
