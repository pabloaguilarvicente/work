import { enGB, es, Locale, pt } from 'date-fns/locale';

export interface TranslationLanguages {
    en: string;
    es: string;
    pt: string;
}

export enum Language {
    EN = 'EN',
    ES = 'ES',
    PT = 'PT',
}

export type LanguageType = (typeof Language)[keyof typeof Language];

export class Languages {
    static getLanguage(): LanguageType {
        const lang = localStorage.getItem('lang')?.toUpperCase() || Language.EN;
        return lang as LanguageType;
    }
}

export function getLocaleByLanguage(value: string): Locale {
    const regex = new RegExp(/^[a-z]{2}-[A-Z]{2}$/);
    let lang = value;
    if (regex.test(value)) {
        lang = value.split('-')[0];
    }

    lang = lang.toLocaleUpperCase();

    switch (lang) {
        case Language.EN:
            return enGB;
        case Language.ES:
            return es;
        case Language.PT:
            return pt;
        default:
            return enGB;
    }
}

export function getLocaleLanguage(): Locale {
    const lang = Languages.getLanguage();
    return getLocaleByLanguage(lang);
}
