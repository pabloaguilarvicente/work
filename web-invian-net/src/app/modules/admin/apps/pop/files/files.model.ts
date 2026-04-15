/* eslint-disable @typescript-eslint/no-explicit-any */
import { inject } from '@angular/core';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { get } from 'lodash-es';

/**
 * Pop Global
 */
export const INFORMATION_TYPES = {
    grouped: {
        key: 'grouped',
        value: 'proof_grouping_type.grouped.label',
        description: 'proof_grouping_type.grouped.description',
    },
    ungrouped: {
        key: 'ungrouped',
        value: 'proof_grouping_type.detailed.label',
        description: 'proof_grouping_type.detailed.description',
    },
};

/**
 * Pop Files Filters
 */
export enum FILTERS_NAMES {
    template = 'template',
    information_type = 'information_type',
    start = 'start',
    end = 'end',
    range = 'range',
    advertiser = 'advertiser',
    campaign = 'campaign',
    arts = 'arts',
    licences = 'licences',
    users = 'users',
    hours = 'hours',
    columns = 'columns',
    types = 'types',
    face_element_types = 'face_element_types',
    unit_types = 'unit_types',
    face_types = 'face_types',
    cities = 'cities',
}

export interface ExtraData {
    id?: number;
    type: FILTERS_NAMES;
    value: string;
    order: number;
    multiple: boolean;
    data?: unknown;
}

export const INPUT_SELECTS_CONFIGS = () => {
    const translateService = inject(TranslateService);

    return {
        [FILTERS_NAMES.template]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: any) => `${translateService.instant('instructions.label')}: ${row.instructions}`,
                settings: {
                    image: {
                        value: 'options.preview_images[0].path',
                        hidden: (row: Template | null) => !get(row, 'options.preview_images[0].path'),
                    },
                },
            },
            serviceParams: {
                route: 'templates',
                params: {
                    fields: ['id', 'name', 'reference', 'file_types', 'options', 'instructions'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    services: ServiceId.POP_V2,
                },
            },
        },
        [FILTERS_NAMES.information_type]: {
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'value',
                captions: 'description',
            },
            dataSource: [
                {
                    key: INFORMATION_TYPES.grouped.key,
                    value: INFORMATION_TYPES.grouped.value,
                    description: INFORMATION_TYPES.grouped.description,
                },
                {
                    key: INFORMATION_TYPES.ungrouped.key,
                    value: INFORMATION_TYPES.ungrouped.value,
                    description: INFORMATION_TYPES.ungrouped.description,
                },
            ],
        },
        [FILTERS_NAMES.advertiser]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: Advertiser | null) => {
                    if (row?.is_agency) {
                        return translateService.instant('agency.media');
                    } else {
                        return row?.agency
                            ? translateService.instant('by.label') + ' ' + row.agency?.name
                            : translateService.instant('advertiser.label');
                    }
                },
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
                tooltip: (row: Advertiser | null) =>
                    !row?.enabled ? translateService.instant('advertiser.disabled.label') : null,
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
        [FILTERS_NAMES.campaign]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
                captions: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return '';

                    return `${Dates.formatRange({
                        start: new Date(row.start_date + DateFormat.START_HOUR),
                        end: new Date(row.finish_date + DateFormat.END_HOUR),
                    })} | ${translateService.instant('integrations.' + row.origin)}`;
                },
                status: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return null;

                    const today = new Date();
                    const start = new Date(row.start_date + DateFormat.START_HOUR);
                    const end = new Date(row.finish_date + DateFormat.END_HOUR);

                    if (today > end) {
                        return 'gray';
                    }

                    if (today > start && today < end) {
                        return 'success';
                    }

                    return 'slate';
                },
                tooltip: (row: Campaign | null) =>
                    !row?.start_date || !row?.finish_date
                        ? translateService.instant('campaign.without_date_range')
                        : null,
                disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
            },
            serviceParams: {
                route: 'campaigns',
                params: {
                    fields: [
                        'id',
                        'name',
                        'description',
                        'contract_code',
                        'start_date',
                        'finish_date',
                        'origin',
                        'operation',
                        'advertiser',
                        'responsable',
                        'created_by',
                    ],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                },
            },
        },
        [FILTERS_NAMES.arts]: {
            multiple: true,
            fieldConfig: {
                value: 'id',
                labels: (row: any) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
                captions: (row: any) => translateService.instant(row.type + '.label'),
                settings: {
                    image: { value: 'path' },
                },
            },
            serviceParams: {
                route: 'arts/expanded',
                params: {
                    fields: [],
                    contains: { fields: ['name', 'media_id'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        [FILTERS_NAMES.licences]: {
            type: 'advanced',
            filter: FILTERS_NAMES.licences,
            label: 'licence.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'unit.name',
                captions: 'unit.face.type.name',
            },
            serviceParams: {
                route: 'pop/v2/licences',
                params: {
                    fields: ['id', 'unit.name', 'unit.face.type.name'],
                    contains: { fields: ['unit.name'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
        [FILTERS_NAMES.users]: {
            type: 'advanced',
            filter: FILTERS_NAMES.users,
            label: 'user.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: (row: any) => `${row.person.name} ${row.person.lastname}`,
                avatar: 'person.avatar_url',
            },
            serviceParams: {
                route: 'persons/users',
                params: {
                    fields: ['id', 'person.name', 'person.lastname', 'person.avatar_url'],
                    contains: { fields: ['person.name', 'person.lastname'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
        [FILTERS_NAMES.hours]: {
            type: 'advanced',
            filter: FILTERS_NAMES.hours,
            label: 'time_system.hours',
            cleanable: true,
            multiple: true,
            searchable: false,
            fieldConfig: {
                value: 'key',
                labels: 'value',
            },
            dataSource: [
                { key: 0, value: '00:00 am' },
                { key: 1, value: '01:00 am' },
                { key: 2, value: '02:00 am' },
                { key: 3, value: '03:00 am' },
                { key: 4, value: '04:00 am' },
                { key: 5, value: '05:00 am' },
                { key: 6, value: '06:00 am' },
                { key: 7, value: '07:00 am' },
                { key: 8, value: '08:00 am' },
                { key: 9, value: '09:00 am' },
                { key: 10, value: '10:00 am' },
                { key: 11, value: '11:00 am' },
                { key: 12, value: '12:00 pm' },
                { key: 13, value: '01:00 pm' },
                { key: 14, value: '02:00 pm' },
                { key: 15, value: '03:00 pm' },
                { key: 16, value: '04:00 pm' },
                { key: 17, value: '05:00 pm' },
                { key: 18, value: '06:00 pm' },
                { key: 19, value: '07:00 pm' },
                { key: 20, value: '08:00 pm' },
                { key: 21, value: '09:00 pm' },
                { key: 22, value: '10:00 pm' },
                { key: 23, value: '11:00 pm' },
            ],
        },
        [FILTERS_NAMES.columns]: {
            type: 'advanced',
            filter: FILTERS_NAMES.columns,
            label: 'columns.label',
            cleanable: false,
            multiple: false,
            searchable: false,
            selectedCounted: false,
            fieldConfig: {
                value: 'key',
                labels: 'key',
            },
            dataSource: [{ key: 1 }, { key: 2 }, { key: 3 }, { key: 4 }, { key: 5 }, { key: 6 }],
        },
        [FILTERS_NAMES.types]: {
            type: 'advanced',
            filter: FILTERS_NAMES.types,
            label: 'type.label',
            cleanable: false,
            multiple: true,
            searchable: false,
            fieldConfig: {
                value: 'key',
                labels: 'value',
                disable: () => {
                    return true;
                },
            },
            dataSource: [
                { key: FileTypes.image, value: 'image.label' },
                { key: FileTypes.video, value: 'video.label' },
            ],
        },
        [FILTERS_NAMES.face_element_types]: {
            type: 'advanced',
            filter: FILTERS_NAMES.face_element_types,
            label: 'element_type.label',
            cleanable: true,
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
        [FILTERS_NAMES.unit_types]: {
            type: 'advanced',
            filter: FILTERS_NAMES.unit_types,
            label: 'unit_types.label',
            cleanable: true,
            multiple: true,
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
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        [FILTERS_NAMES.face_types]: {
            type: 'advanced',
            filter: FILTERS_NAMES.face_types,
            label: 'face_type.label',
            cleanable: true,
            multiple: true,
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
        [FILTERS_NAMES.cities]: {
            type: 'advanced',
            filter: FILTERS_NAMES.cities,
            label: 'city.label',
            cleanable: true,
            multiple: true,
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
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
    };
};

/**
 * UngroupedFile pop/v2/files
 */
export interface IUngroupedFile {
    id: number;
    licence: Licence;
    art: Art;
    instruction: Instruction;
    type: FileTypes;
    path: string;
    size: number;
    duration?: number;
    coordinates?: number[];
    captured: Captured;
    created_at: string;
}

interface Licence {
    id: number;
    manual: boolean;
    schedules_id?: number;
    capture_type: string;
    capture_value?: number;
    enabled: boolean;
    visible: boolean;
    unit: IUnit;
}

export interface Instruction {
    id: number;
    name: string;
    description?: string;
}

interface By {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
}

interface Captured {
    by: By;
    at: string;
}

/**
 * GroupedFile pop/v2/custom/grouped/files
 */
export interface IGroupedFile {
    id: number;
    files: SimpleFile[];
    schedules_id?: number;
    capture_type: string;
    capture_value?: number;
    enabled: boolean;
    visible: boolean;
    unit: IUnit;
}

interface SimpleFile {
    id: number;
    path: string;
    type?: keyof typeof FileTypes;
    size?: number;
    duration?: number;
    art: Art;
    captured_at: string;
    instruction: Instruction;
}

/**
 * Filters
 */
export interface Filters {
    [FILTERS_NAMES.template]: number;
    [FILTERS_NAMES.information_type]: keyof typeof INFORMATION_TYPES;
    [FILTERS_NAMES.start]: string;
    [FILTERS_NAMES.end]: string;
    [FILTERS_NAMES.advertiser]?: number;
    [FILTERS_NAMES.campaign]?: number;
    [FILTERS_NAMES.arts]?: number[];
    [FILTERS_NAMES.licences]?: number[];
    [FILTERS_NAMES.users]?: number[];
    [FILTERS_NAMES.hours]?: number[];
    [FILTERS_NAMES.columns]?: number;
    [FILTERS_NAMES.types]?: FileTypes[];
    [FILTERS_NAMES.face_element_types]?: string;
    [FILTERS_NAMES.unit_types]?: number[];
    [FILTERS_NAMES.face_types]?: number[];
    [FILTERS_NAMES.cities]?: number[];
}

/**
 * Files History
 */
export interface IHistoryFile extends IUngroupedFile {
    checked?: boolean;
}

export interface PopFileStatusCount {
    total: number;
    type: string;
}
