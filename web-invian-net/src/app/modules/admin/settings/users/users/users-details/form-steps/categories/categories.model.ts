import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';

export interface PersonCategory {
    id: number;
    enabled: boolean;
    category: Omit<ClientCategory, 'locked'>;
    persons: Person;
}

interface Person {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
}

export interface PersonCategoryRequest {
    clients_categories: RequestClientCategory[];
}

interface RequestClientCategory {
    id: number;
    enabled: boolean;
}
