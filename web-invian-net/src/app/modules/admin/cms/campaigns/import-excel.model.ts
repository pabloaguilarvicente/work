export interface ImportErrorTemplate {
    cells?: string[];
    count?: number;
    errors: ImportErrorTemplateItem;
    step: number;
}

interface ImportErrorTemplateItem {
    duplicates?: Record<'campaigns' | 'faces' | 'arts' | 'arts_faces', ImportErrorDescription[]>;
    not_found?: Record<
        'operation' | 'advertiser' | 'executive_sale' | 'segment' | 'art' | 'face' | 'distribution',
        ImportErrorDescription[]
    >;
    wrong_values?: ImportErrorDescription[];
    not_acceptable_values?: ImportErrorDescription[];
    not_availables?: NotAvailablesDescription[];
}

export interface ImportErrorDescription {
    cells: string[];
    message: string;
    value: string;
}

export interface NotAvailablesDescription {
    value: string;
    cells: string[];
    dates: NotAvailablesDescriptionDates[];
}

interface NotAvailablesDescriptionDates {
    date_at: string;
    available_seconds: number;
}

export interface ImportExcelResponse {
    errors: ImportError;
    queue_id: number;
    hash: string;
    faces: number;
    campaigns: number;
}

export interface ImportError {
    list: ImportErrorMessage[];
    type: ImportErrorType;
}

export interface ImportErrorMessage {
    column: string;
    solved: boolean;
    value: string;
}

export type ImportErrorType =
    | 'not_found'
    | 'wrong_values'
    | 'empty_cells'
    | 'incorrect_template'
    | 'duplicates'
    | 'not_acceptable_values'
    | 'not_availables';
