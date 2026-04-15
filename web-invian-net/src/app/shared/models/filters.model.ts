/* eslint-disable @typescript-eslint/no-explicit-any */
import { Property } from '@invian/components/form-select-field/form-select-field.models';
import { DateRange } from '@invian/pipes/dates/dates.models';

export interface IClientSettings {
    id?: number;
}

export class ClientSettings implements IClientSettings {
    id?: number;
}

export interface IFilters {
    advancedFilter?: any;
    dateRangeFastFilter?: Property;
    dateRangeFilter?: DateRange<any>;
    hideFilter?: any;
    params?: any;
    route: string;
    search?: string;
    serviceParams?: any;
    simpleFilter?: any;
    sortOrderFilter?: any;
    viewType?: any;
    rangeFilter?: any;
}
