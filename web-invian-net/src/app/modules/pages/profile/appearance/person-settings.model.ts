import { Scheme } from '@fuse/services/config/config.types';
import { Layout } from '@layout/layout.types';
import { Person } from '@shared/models/profile.models';

export interface PersonSettings {
    id: number;
    color_mode: Scheme;
    layout_style: Layout;
    preferred_language?: string;
    notify?: boolean;
    user?: User;
    person?: Person;
}

interface User {
    id: number;
    reload_password: boolean;
    enabled: boolean;
    verified: boolean;
    last_password_change: string;
    last_login: string;
}
