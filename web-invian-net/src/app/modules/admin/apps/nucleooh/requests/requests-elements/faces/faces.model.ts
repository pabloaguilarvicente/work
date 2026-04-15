import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';

export const defaultFacesFilters: FilterColumns[] = [
    {
        type: 'fast',
        filter: 'element_types',
        label: 'element_type.label',
        cleanable: true,
        multiple: false,
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'static',
                name: 'static.label',
            },
            {
                key: 'digital',
                name: 'digital.label',
            },
        ],
    },
    {
        type: 'fast',
        filter: 'unit_types',
        label: 'unit_type.label',
        cleanable: true,
        multiple: false,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
    {
        type: 'fast',
        filter: 'cities',
        label: 'city.label',
        cleanable: true,
        multiple: false,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/cities',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
    {
        type: 'fast',
        filter: 'face_types',
        label: 'face_type.label',
        cleanable: true,
        multiple: false,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/faces/types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    },
];
