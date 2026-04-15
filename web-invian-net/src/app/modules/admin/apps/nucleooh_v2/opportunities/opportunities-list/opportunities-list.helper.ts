import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { Columns } from '@invian/components/table/table.models';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { SortDirection } from '@shared/models/query-params';
import { isBefore } from 'date-fns';
import { Opportunity } from '../opportunity.model';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const OpportunityListColumns: Columns[] = [
    {
        header: { key: 'status', label: 'status.label' },
        cell: 'status',
        type: 'template',
        sortable: true,
        hide: { label: 'status.label', visible: true },
    },
    {
        header: { key: 'generated.name', label: 'created_by.label' },
        cell: 'generated.name',
        type: 'avatar',
        sortable: true,
        hide: { label: 'created_by.label', visible: false },
        settings: {
            tooltip: (row: any) => {
                if (!row.generated) return null;
                return row.generated.name + ' ' + row.generated.lastname;
            },
            avatar: (row: any) => {
                if (!row.generated) return null;
                return {
                    id: row.generated.id,
                    name: row.generated.name,
                    lastname: row.generated.lastname,
                    avatar_url:
                        row.generated.avatar_url === 'invian-sources/images/profile.png'
                            ? undefined
                            : row.generated.avatar_url,
                };
            },
        },
    },
    {
        header: { key: 'responsable.name', label: 'sales_executive.label' },
        cell: 'responsable.name',
        type: 'avatar',
        sortable: true,
        hide: { label: 'sales_executive.label', visible: true },
        settings: {
            tooltip: (row: any) => {
                if (!row.responsable) return null;
                return row.responsable.name + ' ' + row.responsable.lastname;
            },
            avatar: (row: any) => {
                if (!row.responsable) return null;
                return {
                    id: row.responsable.id,
                    name: row.responsable.name,
                    lastname: row.responsable.lastname,
                    avatar_url:
                        row.responsable.avatar_url === 'invian-sources/images/profile.png'
                            ? undefined
                            : row.responsable.avatar_url,
                };
            },
        },
    },
    {
        header: { key: 'name', label: 'name.label' },
        cell: 'name',
        type: 'text',
        sortable: true,
        hide: { label: 'name.label', visible: true },
    },
    {
        header: { key: 'contract_code', label: 'contract_code.label' },
        cell: 'contract_code',
        type: 'text',
        sortable: true,
        hide: { label: 'contract_code.label', visible: false },
    },
    {
        header: { key: 'advertiser.name', label: 'advertiser.label' },
        cell: 'advertiser.name',
        type: 'text',
        sortable: true,
        hide: { label: 'advertiser.label', visible: true },
    },
    {
        header: { key: 'operation.name', label: 'operation_type.label' },
        cell: 'operation.name',
        type: 'text',
        sortable: true,
        hide: { label: 'operation_type.label', visible: false },
    },
    {
        header: { key: 'start_date', label: 'range_dates.label' },
        cell: 'start_date',
        type: 'template',
        sortable: true,
        hide: { label: 'range_dates.label', visible: true },
    },
    {
        header: { key: 'type.name', label: 'opportunity_type.label' },
        cell: 'type.name',
        type: 'template',
        sortable: true,
        hide: { label: 'opportunity_type.label', visible: true },
    },
    {
        header: { key: 'flows', label: 'flows.label' },
        cell: 'flows',
        type: 'template',
        sortable: false,
        hide: { label: 'flows.label', visible: true },
    },
    {
        header: { key: 'campaigns_id_ref', label: 'conversion.label' },
        cell: 'campaigns_id_ref',
        type: 'template',
        sortable: true,
        hide: { label: 'conversion.label', visible: true },
    },
    {
        header: { key: 'converted.at', label: 'converted_date.label' },
        cell: 'converted.at',
        type: 'template',
        sortable: true,
        hide: { label: 'converted_date.label', visible: false },
    },
    {
        header: { key: 'total.arts', label: 'arts.label' },
        cell: 'total.arts',
        type: 'text',
        sortable: true,
        hide: { label: 'arts.label', visible: true },
    },
    {
        header: { key: 'total.faces', label: 'faces.label' },
        cell: 'total.faces',
        type: 'template',
        sortable: false,
        hide: { label: 'faces.label', visible: true },
    },
    {
        header: { key: 'expired_at', label: 'expired_date.label' },
        cell: 'expired_at',
        type: 'template',
        sortable: true,
        hide: { label: 'expired_date.label', visible: true },
    },
    {
        header: { key: 'created_at', label: 'created_date.label' },
        cell: 'created_at',
        type: 'date',
        sortable: true,
        hide: { label: 'created_date.label', visible: false },
    },
    {
        header: { key: 'notifications', label: '' },
        cell: 'notifications',
        type: 'template',
        sortable: false,
        hide: { label: 'notifications.label', visible: true },
    },
    {
        header: { key: 'options', label: '' },
        cell: '',
        type: 'template',
        sortable: false,
        hide: { label: 'options.label', visible: true },
    },
];

export const OpportunityListFilter: FilterColumns[] = [
    {
        type: 'fast',
        filter: 'creators',
        label: 'created_by.label',
        cleanable: true,
        multiple: true,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.person.name} ${row.person.lastname}`,
            captions: 'person.email',
            avatar: 'person.avatar_url',
        },
        serviceParams: {
            route: 'persons/users',
            params: {
                fields: ['id', 'person'],
                contains: { fields: ['person.fullname', 'person.email'] },
                sort: { 'person.name': SortDirection.ASC },
            },
        },
    },
    {
        type: 'fast',
        filter: 'responsables',
        label: 'sales_executive.label',
        cleanable: true,
        multiple: true,
        searchable: true,
        fieldConfig: {
            value: 'id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
    },
    {
        type: 'fast',
        filter: 'advertisers',
        label: 'advertiser.label',
        cleanable: true,
        multiple: true,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: {
            route: 'advertisers',
            params: {
                fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: true,
                type: 'all',
            },
        },
    },
    {
        type: 'fast',
        filter: 'opportunity_types',
        label: 'opportunity_type.label',
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        searchable: true,
        cleanable: true,
        multiple: false,
        serviceParams: {
            route: 'nucleooh/v2/opportunity_types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    },
    {
        type: 'fast',
        filter: 'operation_types',
        label: 'operation_types.label',
        cleanable: true,
        multiple: true,
        searchable: true,
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'types/operations',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    },
    {
        type: 'fast',
        filter: 'status',
        label: 'status.label',
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        searchable: false,
        cleanable: true,
        multiple: true,
        dataSource: [
            {
                id: 'pending',
                name: 'pending.label',
            },
            {
                id: 'approved',
                name: 'approved.label',
            },
            {
                id: 'rejected',
                name: 'rejected.label',
            },
            {
                id: 'observed',
                name: 'observed.label',
            },
            {
                id: 'expired',
                name: 'expired.label',
            },
        ],
    },
    {
        type: 'fast',
        filter: 'is_campaign',
        label: 'converted.label',
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        searchable: false,
        cleanable: true,
        multiple: false,
        dataSource: [
            {
                id: true,
                name: 'yes.label',
            },
            {
                id: false,
                name: 'no.label',
            },
        ],
    },
];

export function opportunityIsExpired(opportunity: Opportunity): boolean {
    if (opportunity.expired_at) {
        return isBefore(new Date(opportunity.expired_at), new Date());
    }

    const customExpiredDate = new Date(opportunity.start_date + DateFormat.END_HOUR);

    return isBefore(customExpiredDate, new Date());
}
