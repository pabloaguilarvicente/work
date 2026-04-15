import { RolesNavigation } from '@modules/admin/settings/users/roles/role.model';

export enum PERMISSIONS_TYPES {
    reader = 'reader',
    editor = 'editor',
}

export const PERMISSIONS_TYPES_METHODS = {
    reader: ['read'],
    editor: ['create', 'update', 'delete'],
};

export interface NavigationNode extends RolesNavigation {
    children?: NavigationNode[];
    permissionsTypes: PERMISSIONS_TYPES[];
    loading?: boolean;
}
