/* eslint-disable @typescript-eslint/no-explicit-any */
import { Rule, RuleAction, RuleCondition } from '@modules/admin/settings/rules/rules/rules.model';

export interface RuleActionGroupCreate {
    rules_actions_id: number;
    connector: 'and' | 'or';
}

export interface RuleActionConditionsCreate {
    rules_actions_groups_id: number;
    rules_conditions_id: number;
}

export interface RuleActionCondition {
    id: number;
    rule_action_group: RuleActionGroup;
    rule_condition: Partial<RuleCondition>;
    rule: Rule;
    created_at: string;
    updated_at: string;
    fullValue?: any;
}
export interface RuleActionGroup {
    id: number;
    connector: string;
    position: number;
    parent_group: any;
    rule_action: RuleAction;
    rule: Rule;
    created_at: string;
    updated_at: string;
}

export enum RuleConditionError {
    EMPTY = 'rule_actions_error.empty',
    INCOMPATIBLE = 'rule_actions_error.incompatible',
}
