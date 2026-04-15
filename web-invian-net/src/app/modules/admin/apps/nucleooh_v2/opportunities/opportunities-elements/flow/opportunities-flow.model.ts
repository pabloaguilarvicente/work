import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { FlowsRequest } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import {
    SettingsForm,
    SettingsFormInput,
} from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Client } from '@modules/pages/organization/organization.models';
import { Person } from '@shared/models/profile.models';
import { SimpleModel } from '@shared/models/simple.model';

export interface OpportunityFlow {
    id: number;
    status: ProcessStatus;
    observation: string;
    closure_category: SimpleModel | null;
    type: SimpleModel;
    opportunity: Opportunity;
    flow: FlowsRequest;
    verified: Person;
    advertiser: Advertiser;
    client: Client;
    created_at: string;
    updated_at: string;
    dependencies: number[];
    opportunity_type_flow: OpportunityTypesFlow;
}

export interface FormInputPermissions {
    user_can_approve: boolean;
    finished_forms: boolean;
    approval_category: string;
    can_not_approve_reason: string;
    can_not_modifiy_arts_reason: string;
    user_is_creator: boolean;
}

export interface OpportunityFlowUpdate {
    closure_categories_id?: number;
    status: 'pending' | 'approved' | 'rejected' | 'expired' | 'cancelled' | 'observed';
    observation?: string;
}

export interface OpportunityFlowForm {
    id: number;
    status: string;
    opportunity_flow: OpportunityFlow;
    form: SettingsForm;
    required: boolean;
    created_at: string;
    updated_at: string;
}

export interface OpportunityForm {
    description: string;
    favorite: boolean;
    category: SimpleModel;
    id: number;
    name: string;
}

export interface OpportunityFlowFormInput {
    id: number;
    value: string | number | boolean | string[] | number[] | null;
    form_input_id: number;
    position: number;
    form: OpportunityForm;
    input: SettingsFormInput;
    opportunity_flow_form: OpportunityFlowForm;
    created_at: string;
    updated_at: string;
    updated: Person;
    required: boolean;
}

export interface OpportunityFlowFormInputsUpdate {
    opportunities_forms_inputs_id?: number;
    value?: string | number | boolean | string[] | number[] | null;
    complete?: boolean;
}
