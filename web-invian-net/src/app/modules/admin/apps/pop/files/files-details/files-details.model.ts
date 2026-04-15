import { FormGroup } from '@angular/forms';
import { ServiceParams, SortDirection } from '@shared/models/query-params';

export enum FormControlNames {
    ADVERTISERS = 'advertisers',
    CAMPAIGNS = 'campaigns',
    INSTRUCTIONS = 'instructions',
    ARTS = 'arts',
    LICENCES = 'licences',
    CAMPAIGN_ARTS = 'campaign_arts',
}

export const defaultServiceParams = {
    [FormControlNames.INSTRUCTIONS]: {
        route: 'instructions',
        params: {
            fields: ['id', 'name', 'description', 'type'],
            contains: { fields: ['name'] },
            sort: { name: SortDirection.ASC },
            paginate: false,
        },
    },
    [FormControlNames.ADVERTISERS]: {
        route: 'advertisers',
        params: {
            fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
            contains: { fields: ['name'] },
            sort: { name: SortDirection.ASC },
            paginate: true,
            type: 'all',
        },
    },
    [FormControlNames.CAMPAIGNS]: {
        route: 'campaigns',
        params: {
            fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date', 'origin'],
            contains: { fields: ['name', 'contract_code'] },
            sort: { id: SortDirection.DESC },
        },
    },
    [FormControlNames.LICENCES]: {
        route: 'pop/v2/licences',
        params: {
            fields: ['id', 'unit.name', 'unit.face.type.name', 'unit.face.id'],
            contains: { fields: ['unit.name', 'unit.face.type.name'] },
            sort: { name: SortDirection.ASC },
        },
    },
    [FormControlNames.ARTS]: {
        route: 'arts',
        params: {
            fields: [],
            contains: { fields: ['media_id', 'name'] },
            sort: { name: SortDirection.ASC },
        },
    },
    [FormControlNames.CAMPAIGN_ARTS]: {
        route: 'arts/expanded',
        params: {
            fields: [],
            contains: { fields: ['media_id', 'name'] },
            sort: { name: SortDirection.ASC },
        },
    },
};

export interface CheckingData {
    formGroup: FormGroup;
    campaignsServiceParams?: ServiceParams;
    artsServiceParams?: ServiceParams;
    licencesServiceParams?: ServiceParams;
}

export enum CampaignsOptions {
    'with' = 'with',
    'without' = 'without',
}

export enum CheckingType {
    'detailed' = 'detailed',
    'grouped' = 'grouped',
}
