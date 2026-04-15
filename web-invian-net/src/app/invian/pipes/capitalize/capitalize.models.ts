/**
 *
 * @param word type string or null
 * @param all type boolean
 * @returns type string
 */
export function capitalize(word: string | null, all = true): string {
    if (!word) return '';

    if (!all) return word.charAt(0).toUpperCase() + word.slice(1);

    return word.replace(/(?:^|\s)\S/g, (res) => {
        return res.toUpperCase();
    });
}
