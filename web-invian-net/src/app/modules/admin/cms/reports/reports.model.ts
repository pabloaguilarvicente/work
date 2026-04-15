import { inject } from '@angular/core';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { get } from 'lodash-es';

/**
 * Reports Filters
 */
export enum FILTERS_NAMES {
    template = 'template',
    advertiser = 'advertiser',
    campaign = 'campaign',
    ranges = 'ranges',
    facesAssigned = 'facesAssigned',
}

interface FiltersFieldConfig extends SelectorConfig {
    multiple: boolean;
}

export function INPUT_SELECTS_CONFIGS(): Record<FILTERS_NAMES, FiltersFieldConfig> {
    const translateService = inject(TranslateService);

    return {
        [FILTERS_NAMES.template]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                settings: {
                    image: {
                        value: 'options.preview_images[0].path',
                        hidden: (row: Template | null) => !get(row, 'options.preview_images[0].path'),
                    },
                },
            },
            dataSource: [],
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
                    ],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                },
            },
        },
        [FILTERS_NAMES.ranges]: {} as FiltersFieldConfig,
        [FILTERS_NAMES.facesAssigned]: {
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: true,
                    name: 'faces.assigned',
                },
                {
                    key: false,
                    name: 'faces.unassigned',
                },
            ],
        },
    };
}

export interface Filters {
    [FILTERS_NAMES.template]: number;
    [FILTERS_NAMES.advertiser]?: number;
    [FILTERS_NAMES.campaign]?: number;
    [FILTERS_NAMES.ranges]?: DateRange<Date> | null;
    [FILTERS_NAMES.facesAssigned]?: boolean;
}
