/**
 * Decodes a Unicode string by replacing Unicode escape sequences with their corresponding characters.
 *
 * @param str - The Unicode string to decode.
 * @returns The decoded string.
 */
export const decodeUnicode = (str: string): string => {
    return str.replace(/\\u[\dA-F]{4}/gi, (match) => {
        return String.fromCharCode(parseInt(match.replace(/\\u/g, ''), 16));
    });
};
