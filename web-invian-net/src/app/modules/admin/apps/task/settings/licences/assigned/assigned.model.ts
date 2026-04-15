import { Columns } from '@invian/components/table/table.models';
import { ServiceParams } from '@shared/models/query-params';

export const unitsColumns: Columns[] = [
    {
        header: { key: 'unit.name', label: 'unit.label' },
        cell: 'unit.name',
        type: 'template',
        sortable: true,
        hide: { label: 'unit.label', visible: true },
    },
    {
        header: { key: 'unit.type.name', label: 'unit_type.label' },
        cell: 'unit.type.name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit_type.label', visible: true },
    },
    {
        header: { key: 'unit.type_element', label: 'element_type.label' },
        cell: 'unit.type_element',
        type: 'template',
        sortable: true,
        hide: { label: 'element_type.label', visible: true },
    },
    {
        header: { key: 'city.name', label: 'city.label' },
        cell: 'city.name',
        type: 'text',
        sortable: true,
        hide: { label: 'city.label', visible: true },
    },
    {
        header: { key: 'options', label: '' },
        cell: 'options',
        type: 'template',
        sortable: false,
        hide: { label: '', visible: true },
    },
];

export const facesColumns: Columns[] = [
    {
        header: { key: 'unit.name', label: 'unit.label' },
        cell: 'unit.name',
        type: 'template',
        sortable: true,
        hide: { label: 'unit.label', visible: true },
    },
    {
        header: { key: 'face.type.name', label: 'face_type.label' },
        cell: 'face.type.name',
        type: 'text',
        sortable: true,
        hide: { label: 'face_type.label', visible: true },
    },
    {
        header: { key: 'unit.type.name', label: 'unit_type.label' },
        cell: 'unit.type.name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit_type.label', visible: true },
    },
    {
        header: { key: 'face.type_element', label: 'element_type.label' },
        cell: 'face.type_element',
        type: 'template',
        sortable: true,
        hide: { label: 'element_type.label', visible: true },
    },
    {
        header: { key: 'city.name', label: 'city.label' },
        cell: 'city.name',
        type: 'text',
        sortable: true,
        hide: { label: 'city.label', visible: true },
    },
    {
        header: { key: 'options', label: '' },
        cell: 'options',
        type: 'template',
        sortable: false,
        hide: { label: '', visible: true },
    },
];

export const unitsServiceParams: ServiceParams = {
    route: 'task/licences',
    params: {
        contains: { fields: ['unit.name'] },
        type_licences: 'unit',
    },
};

export const facesServiceParams: ServiceParams = {
    route: 'task/licences',
    params: {
        contains: { fields: ['unit.name'] },
        type_licences: 'face',
    },
};
