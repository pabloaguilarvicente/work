import { Columns } from '@invian/components/table/table.models';
import { ServiceParams } from '@shared/models/query-params';

export const unitsColumns: Columns[] = [
    {
        header: { key: 'name', label: 'unit.label' },
        cell: 'name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit.label', visible: true },
    },
    {
        header: { key: 'type_unit.name', label: 'unit_type.label' },
        cell: 'type_unit.name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit_type.label', visible: true },
    },
    {
        header: { key: 'type_element', label: 'element_type.label' },
        cell: 'type_element',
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
        header: { key: 'add', label: '' },
        cell: 'add',
        type: 'template',
        sortable: false,
        hide: { label: '', visible: true },
    },
];

export const facesColumns: Columns[] = [
    {
        header: { key: 'unit.name', label: 'unit.label' },
        cell: 'unit.name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit.label', visible: true },
    },
    {
        header: { key: 'type_face.name', label: 'face_type.label' },
        cell: 'type_face.name',
        type: 'text',
        sortable: true,
        hide: { label: 'face_type.label', visible: true },
    },
    {
        header: { key: 'type_unit.name', label: 'unit_type.label' },
        cell: 'type_unit.name',
        type: 'text',
        sortable: true,
        hide: { label: 'unit_type.label', visible: true },
    },
    {
        header: { key: 'type_element', label: 'element_type.label' },
        cell: 'type_element',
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
        header: { key: 'add', label: '' },
        cell: 'add',
        type: 'template',
        sortable: false,
        hide: { label: '', visible: true },
    },
];

export const unitsServiceParams: ServiceParams = {
    route: 'task/custom/units',
    params: {
        contains: { fields: ['name'] },
        assigned: false,
    },
};

export const facesServiceParams: ServiceParams = {
    route: 'task/custom/units/faces',
    params: {
        contains: { fields: ['unit.name'] },
        assigned: false,
    },
};
