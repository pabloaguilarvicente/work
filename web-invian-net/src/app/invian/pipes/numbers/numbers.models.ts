/* eslint-disable @typescript-eslint/no-explicit-any */
import { setNumberFormat } from '@shared/functions/set-number-format';
import { get, isNull, last, reduce, sortBy } from 'lodash-es';

export enum Country {
    US = 'US',
    PE = 'PE',
    CL = 'CL',
    BR = 'BR',
    MX = 'MX',
}

export default class Numbers {
    static format(value: string | number | null): string {
        if (isNull(value)) return '';

        if (typeof value === 'string') value = parseInt(value, 10);

        if (isNaN(value)) return '';

        const profile = JSON.parse(localStorage.getItem('profile') as string);
        const locale = getLocaleByCountry(get(profile, 'client.country.abbr', Country.US)?.toUpperCase());

        return setNumberFormat(locale, value, 0);
    }

    static formatWithUnit(value: string | number | null): string {
        if (isNull(value)) return '';

        if (typeof value === 'string') value = parseInt(value, 10);

        if (isNaN(value)) return '';

        if (value < 1000) {
            return `${value}`;
        }

        let result = '';

        if (value >= 1000 && value < 1_000_000) {
            result = `${(value / 1000).toFixed(1)} K`;
        }

        if (value >= 1_000_000 && value < 1_000_000_000) {
            result = `${(value / 1_000_000).toFixed(1)} M`;
        }

        if (value >= 1_000_000_000) {
            result = `${(value / 1_000_000_000).toFixed(1)} B`;
        }

        if (result.includes('.0')) {
            result = result.replace('.0', '');
        }

        return result;
    }

    static groupConsecutiveNumbers(arr: number[]): { start: number; end: number }[] {
        const sorted = sortBy(arr);
        return reduce(
            sorted,
            (result, num) => {
                const lasty = last(result);
                if (!lasty || num !== lasty.end + 1) {
                    result.push({ start: num, end: num });
                } else {
                    lasty.end = num;
                }
                return result;
            },
            [] as { start: number; end: number }[]
        );
    }

    static computePercentage(value: number | string, total: number | string, maxDecimals = 1): string {
        const valueNum = typeof value === 'string' ? parseFloat(value) : value;
        const totalNum = typeof total === 'string' ? parseFloat(total) : total;

        if (totalNum === 0) return '0%';

        const returnValue = ((valueNum / totalNum) * 100).toFixed(maxDecimals);
        const [integerPart, decimalPart] = returnValue.split('.');

        if (decimalPart && decimalPart.length > 0 && Number(decimalPart) === 0) {
            return integerPart + '%';
        }

        return `${returnValue}%`;
    }

    /**
     * Calculates the mode of an array of numbers.
     * @param value type number[]
     * @returns type number | null
     */
    static mode(value: number[]): number | null {
        if (value.length === 0) return null;

        const frequencyMap: Record<number, number> = {};
        let maxFrequency = 0;
        let modeValue: number | null = null;

        for (const num of value) {
            frequencyMap[num] = (frequencyMap[num] || 0) + 1;

            if (frequencyMap[num] > maxFrequency) {
                maxFrequency = frequencyMap[num];
                modeValue = num;
            }
        }

        return modeValue;
    }

    static toFixed(value: number, decimals = 0): number {
        const decimal = value.toFixed(decimals);

        // Prevent scientific notation and floating-point errors
        if (decimal.includes('.')) {
            return +(+decimal).toFixed(20);
        }

        return parseFloat(decimal);
    }

    static isNumber(value: any): boolean {
        return !isNaN(value) && !isNull(value) && value !== '' && !isNaN(parseFloat(value));
    }
}

function getLocaleByCountry(value: string): string {
    switch (value) {
        case Country.PE:
            return 'es-PE';
        case Country.BR:
            return 'pt-BR';
        case Country.MX:
            return 'es-MX';
        case Country.CL:
            return 'es-CL';
        default:
            return 'en-PE';
    }
}
