/* eslint-disable @typescript-eslint/no-explicit-any */
import { PreviewConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { ServiceParams } from '@shared/models/query-params';

/**
 * @property fieldConfig { FieldConfig } - configuration of the select field
 * @property serviceParams? { ServiceParams } - service to get the data
 * @property dataSource? { T = any } - data to show in the select field
 */
export interface SelectorConfig<T = any> {
    fieldConfig: FieldConfig<T>;
    serviceParams?: ServiceParams | null;
    dataSource?: T[] | null;
}

export interface SelectorPreviewConfig<T = any> {
    previewConfig: PreviewConfig;
    serviceParams?: ServiceParams;
    dataSource?: T[];
}

/**
 * @property value { string } - value of the select field
 * @property image? { string } - image of the select field
 * @property avatar? { string } - avatar of the select field
 * @property status? { (row: T) => StatusColor | null } - status of the select field
 * @property labels { string | Property[] | ((row: T) => string) } - labels of the select field
 * @property captions? { string | Property[] | ((row: T) => string) } - captions of the select field
 * @property tooltip? { (row: T) => string | null } - tooltip of the select field
 * @property disable? { (row: T) => boolean } - disable of the select field
 * @property hidden? { (row: T) => boolean } - hidden of the select field
 * @property dataSourceSearchFields? { string | string[] } - search fields of the dataSource
 */
export interface FieldConfig<T = any> {
    value: string;
    labels: string | Property[] | ((row: T | null) => string);
    captions?: string | Property[] | ((row: T | null) => string);
    tooltip?: (row: T | null) => string | null;
    disable?: (row: T | null) => boolean;
    avatar?: string;
    status?: (row: T | null) => StatusColor | null;
    settings?: {
        image?: {
            value?: string | ((row: T | null) => string);
            hidden?: (row: T | null) => boolean;
        };
        icon?: {
            value?: string | ((row: T | null) => string);
            hidden?: (row: T | null) => boolean;
        };
        showCaptionSelection?: boolean;
        dataSourceSearchFields?: string | string[];
        validationPattern?: RegExp;
    };
}

/**
 * @property before? { string } - string before the value
 * @property value { string } - value of the property
 * @property after? { string } - string after the value
 */
export interface Property {
    before?: string;
    value?: string;
    after?: string;
}

export type StatusColor = 'warn' | 'success' | 'warning' | 'gray' | 'slate';
