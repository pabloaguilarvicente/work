import { TranslationLanguages } from '@core/translate/translate.model';

export interface Activity {
    id: number;
    name: string;
    description: string;
    translation: ActivityTranslation;
}
interface ActivityTranslation {
    name: TranslationLanguages;
    description: TranslationLanguages;
}
