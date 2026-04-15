export function isJsonString(string: string | null | undefined): boolean {
    if (!string) return false;

    try {
        JSON.parse(string);
    } catch {
        return false;
    }

    return true;
}
