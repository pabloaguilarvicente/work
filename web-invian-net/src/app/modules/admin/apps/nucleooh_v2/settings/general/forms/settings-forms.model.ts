/* eslint-disable @typescript-eslint/no-explicit-any */
import { Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import {
    SettingsInputOptions,
    SettingsInputType,
} from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { SimpleModel } from '@shared/models/simple.model';

export interface SettingsForm {
    id: number;
    name: string;
    description: string;
    created_at: string;
    updated_at: string;
    required: boolean;
    category: SimpleModel;
    options: SettingsFormOptions;
}

export interface SettingsFormOptions {
    editors: FormEditor[];
}

export enum FormEditor {
    CREATOR = 'creator',
    FLOW_RESPONSIBLE = 'flow_responsible',
}

export interface SettingsFormInput {
    id: number;
    position: number;
    input_id: number;
    name: string;
    type: SettingsInputType;
    average_time: number;
    description: any;
    options: SettingsInputOptions;
    enabled: boolean;
    visible: boolean;
    required: boolean;
    shortcut: boolean;
    form: SettingsForm;
    created_at: string;
    updated_at: string;
}

export interface SettingsFormInputCreate {
    forms_id: number;
    inputs_id: number;
    position?: number;
}

export interface SettingsFormFlowCreate {
    forms_id: number;
    flows_id: number;
}

export interface SettingFormFlow {
    id: number;
    flow: Flows;
    form: SettingsForm;
    created_at: string;
    updated_at: string;
}
