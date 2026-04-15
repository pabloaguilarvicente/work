import { TranslationLanguages } from '@core/translate/translate.model';
import { Activity } from '@modules/admin/settings/rules/activities/activities.model';

export interface Action {
    id: number;
    name: string;
    description: string;
    translation: ActionTranslation;
    activity: Activity;
    created_at: string;
    updated_at: string;
}

export interface ActionTranslation {
    name: TranslationLanguages;
    description: TranslationLanguages;
}
