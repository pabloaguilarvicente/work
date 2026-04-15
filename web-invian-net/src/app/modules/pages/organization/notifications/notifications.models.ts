export interface NotificationTypes {
    id: string;
    name: string;
}

export const notificationTypes = [
    {
        id: 'types_elements',
        name: 'element_types.label',
    },
    {
        id: 'types_units',
        name: 'unit_types.label',
    },
    {
        id: 'cities',
        name: 'cities.label',
    },
    {
        id: 'routes',
        name: 'routes.label',
    },
];

export enum ElementTypes {
    digital = 'digital',
    mixed = 'mixed',
    static = 'static',
}
