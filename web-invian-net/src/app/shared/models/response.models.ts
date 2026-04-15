/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ResponseI<T = any> {
    error: boolean;
    message: string;
    code: number;
    data: T;
}

export interface PaginatedResponse<T = any> extends ResponseI {
    data: T;
    meta: Meta;
}

export interface Meta {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
    from: number;
    to: number;
}
