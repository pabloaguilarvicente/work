/**
 * add base to url
 * @param url type string, example: /art/index.html
 * @param host type string
 * @returns type string, example: https://www.example.com/art/index.html
 */
export function prepareUrl(url: string, host: string): string {
    // Check if it is an empty string
    if (!url) return url;

    url = isAbsoluteUrl(url) ? url : host + '/' + url;
    return url.replace(/([^:]\/)\/+/g, '$1');
}

/**
 * Check if the url is absolute
 * @param url type string
 * @returns type boolean
 */
export function isAbsoluteUrl(url: string): boolean {
    const absolutePattern = /^http(s)?:\/\//i;
    return absolutePattern.test(url);
}
