/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * @property [key: string] { string | string[] | number | number[] } - any other parameter
 */
export interface QueryParams {
    fields?: string[];
    contains?: Contains;
    sort?: Sort;
    offset?: number;
    limit?: number;
    paginate?: boolean;
    [key: string]: any;
}

interface Contains {
    fields?: string[] | null;
    text?: string | null;
}

type Sort = Record<string, SortDirection>;

export enum SortDirection {
    ASC = 'asc',
    DESC = 'desc',
}

/**
 * @property route { string } - service route
 * @property params? { QueryParams } - optional parameters sent to the service
 */
export interface ServiceParams {
    route: string;
    params?: QueryParams;
}

/**
 * Timestamps parameters in the service
 */
export interface Timestamps {
    created_at: string;
    updated_at: string;
}

/**
 * Timestamps parameters in the service with user
 */
export interface TimestampsBy extends Timestamps {
    created_by: number;
    updated_by: number;
}
