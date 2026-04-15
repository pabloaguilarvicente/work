/* eslint-disable @typescript-eslint/no-explicit-any */
import { FieldConfig } from '@invian/components/form-select-field/form-select-field.models';
import { ServiceParams } from '@shared/models/query-params';

/**
 * @property type { 'fast' | 'advanced' } - type of the filter
 * @property filter { string } - filter to apply
 * @property label { string } - label to show in the select field
 * @property placeholder? { string } - placeholder to show in the select field
 * @property cleanable? { boolean } - indicates if the filter is cleanable
 * @property multiple? { boolean } - indicates if the filter is multiple
 * @property searchable? { boolean } - indicates if the filter is searchable
 * @property fieldConfig { FieldConfig } - field config to show in the select field
 * @property serviceParams? { ServiceParams } - service to get the data
 * @property dataSource? { any[] } - data to show in the select field
 */
export interface FilterColumns {
    type: keyof typeof MenuType;
    filter: string;
    label: string;
    placeholder?: string;
    cleanable?: boolean;
    multiple?: boolean;
    searchable?: boolean;
    disabled?: boolean;
    tooltip?: string;
    togglePosition?: 'before' | 'after';
    selectedCounted?: boolean;
    fieldConfig: FieldConfig;
    serviceParams?: ServiceParams;
    dataSource?: any[];
}

export enum MenuType {
    fast = 'fast',
    advanced = 'advanced',
}

export type FilterOptions = Record<string, any>;
