import { setNumberFormat } from '@shared/functions/set-number-format';
import { get, isNull } from 'lodash-es';

export enum Currency {
    USD = 'USD',
    PEN = 'PEN',
    CLP = 'CLP',
    BRL = 'BRL',
    MXN = 'MXN',
}

export type CurrencyType = (typeof Currency)[keyof typeof Currency];

export class Currencies {
    /**
     *
     * @param value type string or number
     * @param with_symbol type boolean
     * @returns type string
     */
    static format(value: string | number | null, with_symbol?: boolean): string {
        if (isNull(value)) return '';

        if (typeof value === 'string') value = parseInt(value, 10);

        if (isNaN(value)) return '';

        const currency = Currencies.getCurrency();
        let data: string;

        switch (currency) {
            case Currency.CLP:
                data = setNumberFormat(getLocaleByCurrency(currency), value, 0);
                break;
            case Currency.BRL:
                if (value % 1 === 0 || value % 1 > 0.99) {
                    data = setNumberFormat(getLocaleByCurrency(currency), value, 0);
                } else {
                    data = setNumberFormat(getLocaleByCurrency(currency), value, 2);
                }
                break;
            default:
                /**
                 * Enters here: USD, PEN, MXN
                 */
                data = setNumberFormat(getLocaleByCurrency(currency), value, 2);
                break;
        }

        return with_symbol ? `${currency} ${data}` : data;
    }

    /**
     * Gets the currency configured in the client
     * example: USD, PEN, CLP, BRL, MXN
     * @returns type string
     */
    static getCurrency(): CurrencyType {
        const profile = JSON.parse(localStorage.getItem('profile') as string);
        const currency = get(profile, 'client.settings.currency.code', Currency.USD).toLocaleUpperCase();
        return currency;
    }
}

export function getLocaleByCurrency(value: string): string {
    switch (value) {
        case Currency.USD:
            return 'en-US';
        case Currency.PEN:
            return 'es-PE';
        case Currency.CLP:
            return 'es-CL';
        case Currency.BRL:
            return 'pt-BR';
        case Currency.MXN:
            return 'es-MX';
        default:
            return 'en-US';
    }
}
