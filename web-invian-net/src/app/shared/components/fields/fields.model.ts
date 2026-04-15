export interface Field {
    key?: string;
    name: string;
    label?: string;
    placeholder?: string;
    type: FieldType | null;
    validators?: FieldValidators;
    decorator: FieldDecorator | null;
    items?: FieldItem[];
    options?: FieldOption[];
}

type FieldType = 'validator' | 'input' | 'textarea' | 'select' | 'range';

export interface FieldValidators {
    type?: ValidatorType;
    required: boolean;
    min_value?: number;
    max_value?: number;
    min_length?: number;
    max_length?: number;
}

type ValidatorType = 'number' | 'string' | 'array';

export const FieldDecorators: Record<string, FieldDecorator> = {
    max_quantity_rows: {
        label: 'max_quantity_rows.label',
    },
    max_quantity_activities: {
        label: 'max_quantity_activities.label',
    },
    task_id: {
        label: 'tasks.label',
    },
    tasks_id: {
        label: 'tasks.label',
    },
    tasks: {
        label: 'tasks.label',
    },
    work_orders: {
        label: 'work_orders.label',
    },
    advertiser: {
        label: 'advertiser.label',
        placeholder: 'advertiser.placeholder',
    },
    campaign: {
        label: 'campaign.label',
        placeholder: 'campaign.placeholder',
    },
    segment: {
        label: 'segment.fourteenth',
        placeholder: 'segment.placeholder',
    },
    responsable: {
        label: 'responsible.label',
        placeholder: 'responsible.placeholder',
    },
    ranges: {
        label: 'range_dates.label',
    },
    revision: {
        label: 'revision.label',
        placeholder: 'revision.placeholder',
    },
    approval: {
        label: 'approval.label',
        placeholder: 'approval.placeholder',
    },
    observation: {
        label: 'observation.label',
        placeholder: 'observation.placeholder',
    },
    template_type: {
        label: 'type.label',
        placeholder: 'type.select',
    },
    type: {
        label: 'type.label',
        placeholder: 'type.select',
    },
    file_name: {
        label: 'file_name.label',
        placeholder: 'file_name.placeholder',
    },
    file_url: {
        label: 'file_url.label',
        placeholder: 'file_url.placeholder',
    },
};

export interface FieldDecorator {
    label?: string;
    placeholder?: string;
}

interface FieldItem {
    name: string;
    type: FieldItemType;
    validators?: FieldValidators;
}

type FieldItemType = 'date' | 'string' | 'number';

interface FieldOption {
    name: string;
    description: string | null;
    value: string | number;
}
