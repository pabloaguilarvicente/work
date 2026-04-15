/**
 *
 * @param locale type string
 * @param value type number
 * @param fraction type number
 * @returns type string
 */
export function setNumberFormat(locale: string, value: number, fraction: number): string {
    const f = new Intl.NumberFormat(locale, {
        style: 'decimal',
        minimumFractionDigits: fraction,
    });

    return f.format(value);
}
