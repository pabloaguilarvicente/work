/* eslint-disable @typescript-eslint/no-explicit-any */
import { User } from '@invian/components/user/user.model';
import { SortDirection } from '@shared/models/query-params';
import { get, omit, orderBy, pick } from 'lodash-es';

/**
 * @property header { Header } - data to display in header
 * @property cell { Cell[] | string } - data to display in cell
 * @property type { 'text' | 'template' | 'delete_option' }
 * @property sortable { boolean } - sortable field
 * @property hide? { Hide } - data to show in hide
 * @property settings? { Hide } - Transforms the data to display
 */
export interface Columns<T = any> {
    header: Header;
    cell: Cell[] | string;
    type: ColumnTypes;
    sortable: boolean;
    hide?: Hide;
    settings?: {
        disable?: (row?: T) => boolean;
        tooltip?: (row: T) => string | null;
        hidden?: (row: T) => boolean;
        icon?: string;
        avatar?: (row: T) => User | null;
        avatars?: (row: T) => User[] | null;
        delete_modal?: boolean;
        isSelectedColumn?: () => boolean;
        color?: 'primary' | 'accent' | 'warn';
    };
}

/**
 * @property key
 * @property label
 */
export interface Header {
    key: string;
    label: string;
}

/**
 * @property before
 * @property value
 * @property after
 */
export interface Cell {
    before?: string;
    value: string;
    after?: string;
}

export type ColumnTypes =
    | 'text'
    | 'template'
    | 'delete_option'
    | 'priority'
    | 'date'
    | 'status'
    | 'image'
    | 'avatar'
    | 'avatars'
    | 'translate'
    | 'selectable';

/**
 * @property label
 * @property visible
 * @property hideable
 */
export interface Hide {
    label: string;
    visible: boolean;
    hideable?: boolean;
}

/**
 * @property active
 * @property direction
 */
export interface Sort {
    active: string;
    direction: SortDirection;
}

/**
 *
 * @param data - object to evaluate
 * @param sortHeaderId - id of the header to sort
 * @returns
 */
export function sortingDataAccessor(data: any, sortHeaderId: string): any {
    return get(data, sortHeaderId, null);
}

/**
 *
 * @param object - object to evaluate
 * @param filter - text to search
 * @param filterType - optional type for advanced search
 * @param fields - fields to include or exclude
 * @returns
 */
export function filterPredicate(
    object: any,
    filter: string | null,
    filterType?: 'include' | 'exclude',
    fields?: string | string[]
): boolean {
    if (!filter) return true;

    filter = filter.trim().toLowerCase();

    switch (filterType) {
        case 'include':
            object = pick(object, fields || '');
            break;
        case 'exclude':
            object = omit(object, fields || '');
            break;
    }

    for (const key in object) {
        if (typeof object[key] === 'object') {
            const result = filterPredicate(object[key], filter);
            if (result) return true;
        } else {
            if (object[key]?.toString().toLowerCase().includes(filter)) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Sorts the data source based on the provided sort parameters.
 *
 * @param data - The array of data to be sorted.
 * @param sort - type Sort
 * @returns The sorted array of data.
 */
export function sortDataSource<T>(data: T[], sort: Sort): T[] {
    return orderBy(data, [sort.active], [sort.direction]);
}

export function matchesString<T>(value: T, filterValue?: T): boolean {
    return !filterValue || filterValue === value;
}

export function matchesArray<T>(value: T, filterValues?: T[]): boolean {
    return !filterValues || filterValues.length === 0 || filterValues.includes(value);
}
