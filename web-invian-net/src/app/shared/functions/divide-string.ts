/**
 * Divide the string value by the first separator found and add the separator to the shorter part
 * @param value : string - value to divide
 * @param separator : string - separator to divide the value
 * @returns
 */
export function divideString(value: string, separator = '-'): string[] {
    if (value.length === 0) return ['', ''];

    const index = value.indexOf(separator);

    const firstPart = value.slice(0, index);
    const secondPart = value.slice(index + 1);

    if (firstPart.length > secondPart.length) {
        return [firstPart, ' ' + separator + ' ' + secondPart];
    } else {
        return [firstPart + ' ' + separator + ' ', secondPart];
    }
}
