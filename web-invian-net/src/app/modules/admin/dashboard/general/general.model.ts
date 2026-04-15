/* eslint-disable @typescript-eslint/no-explicit-any */

export interface DashboardGeneralValue {
    date: string;
    end: string;
    start: string;
    total: number;
    by?: any;
}

export enum DasboardGeneralGroupingType {
    GENERAL = 'general',
    OPERATION_TYPE = 'operation_types',
    ADVERTISERS = 'advertisers',
    CAMPAIGN_ORIGIN = 'campaign_origins',
    SALES_EXECUTIVE = 'responsables',
    UNIT_TYPE = 'unit_types',
    CITY = 'cities',
    ELEMENT_TYPE = 'element_types',
}
