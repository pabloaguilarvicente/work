import { TranslationLanguages } from '@core/translate/translate.model';
import { Activity } from '@modules/admin/settings/rules/activities/activities.model';

export interface Condition {
    id: number;
    name: string;
    description: string;
    translation: ConditionTranslation;
    activity: Activity;
    created_at: string;
    updated_at: string;
}

interface ConditionTranslation {
    name: TranslationLanguages;
    description: TranslationLanguages;
}

export enum ConditionSelectOption {
    OPPORTUNITY_TYPE = 'opportunity_type',
}
