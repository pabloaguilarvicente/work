export interface CreatorUpdaterInfo {
    id: number | null;
    name?: string;
    lastname?: string;
    date?: string;
    avatar_url?: string;
}

export interface CreatorUpdaterMap {
    creator: CreatorUpdaterInfo;
    updater?: CreatorUpdaterInfo;
    last_password_reset?: CreatorUpdaterInfo;
}
