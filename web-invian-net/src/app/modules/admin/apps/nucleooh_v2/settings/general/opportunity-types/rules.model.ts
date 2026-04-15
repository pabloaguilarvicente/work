export interface FlowRules {
    opportunity_types_id: number | null;
    days_to_expire: number | null;
    end_opportunity_types_flows_id: number | null;
    start_opportunity_types_flows_id: number | null;
}

export interface FlowRulesUpdate {
    rules_conditions_details_id: number;
    value: number;
}

export type FlowRulesUpdatePayload = FlowRulesUpdate | FlowRulesUpdate[];

export interface FlowRulesResponse {
    id: number;
    opportunity_type: FlowRulesOpportunityType;
    rule: FlowRulesRule;
    rules_conditions: FlowRulesCondition[];
    rules_actions: FlowRulesAction[];
    created_at: string;
    updated_at: string;
}

export interface FlowRulesOpportunityType {
    id: number;
    name: string;
    description: string | null;
    color: string | null;
}

export interface FlowRulesRule {
    id: number;
    name: string;
    description: string | null;
    created_from: string;
}

export interface FlowRulesCondition {
    id: number;
    details: FlowRulesConditionDetail[];
}

export interface FlowRulesConditionDetail {
    id: number;
    key_name: 'days_to_expire' | 'end_opportunity_types_flows_id' | 'start_opportunity_types_flows_id';
    value: number;
    type: string;
    required: boolean;
    options: Record<string, string> | [];
    translation: FlowRulesConditionDetailTranslation;
}

export interface FlowRulesConditionDetailTranslation {
    name: TranslationRecord;
    label: TranslationRecord;
    description: TranslationRecord;
}

export interface TranslationRecord {
    en: string | null;
    es: string | null;
    pt: string | null;
}

export interface FlowRulesAction {
    id: number;
    details: unknown[];
}
