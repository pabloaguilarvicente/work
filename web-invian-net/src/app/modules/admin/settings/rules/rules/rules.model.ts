/* eslint-disable @typescript-eslint/no-explicit-any */
import { TranslationLanguages } from '@core/translate/translate.model';
import { Action } from '@modules/admin/settings/rules/actions/actions.model';
import { Activity } from '@modules/admin/settings/rules/activities/activities.model';
import { Condition } from '@modules/admin/settings/rules/conditions/conditions.model';
import { QueryParams } from '@shared/models/query-params';
import { InvianService } from '@shared/models/services.model';

export interface RuleCreate {
    activities_id: number;
    name: string;
    description?: string;
    enabled?: boolean;
}

export interface RuleParams extends QueryParams {
    is_cron_job: boolean;
    enabled: boolean;
    activity: number;
    services: number[];
}

export interface Rule {
    id: number;
    name: string;
    description?: string;
    is_cron_job: boolean;
    enabled: boolean;
    activity: Activity;
    service: InvianService;
    created_at: string;
    updated_at: string;
}

export interface RuleCondition {
    id: number;
    rule: Rule;
    condition: Condition;
    created_at: string;
    updated_at: string;
}

export interface RuleAction {
    id: number;
    rule: Rule;
    action: Action;
    created_at: string;
    updated_at: string;
    position: number;
}

export interface RuleConditionDetail {
    id: number;
    rules_conditions_id: number;
    value: number | string | boolean | number[];
    rule: Rule;
    condition_detail: ConditionDetail;
    created_at: string;
    updated_at: string;
    fullValue?: any;
}

export interface RuleActionDetail {
    id: number;
    rules_actions_id: number;
    value: any;
    rule: Rule;
    action_detail: ActionDetail;
    created_at: string;
    updated_at: string;
}
export interface ConditionDetail {
    id: number;
    name: string;
    description: string;
    type: string;
    options: ConditionOption;
    translation: Translation;
    condition: Condition;
}

export interface ActionDetail {
    id: number;
    name: string;
    description: string;
    type: string;
    options: ConditionOption;
    translation: Translation;
    action: Action;
}

export interface ConditionOption {
    select?: string;
    multi_select?: string;
}

interface Translation {
    name: TranslationLanguages;
    description: TranslationLanguages;
}

export interface RuleConditionCreate {
    rules_id: number;
    conditions_id: number;
}

export interface RuleActionCreate {
    rules_id: number;
    actions_id: number;
}
