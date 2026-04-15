/* eslint-disable @typescript-eslint/no-explicit-any */
import { environment } from '@environment';
import { prepareUrl } from '@shared/functions/prepare-url';
import { URIHelper } from '@shared/models/uri-helper';

export class BaseUrl {
    /**
     *
     * @param url type string or null
     * @returns type string
     */
    static format(url: string | null | undefined): string {
        if (!url) return '';

        return prepareUrl(url, environment.baseFileUrl);
    }

    /**
     * Return Base Url
     * @param path type string or null
     * @returns type string
     */
    static deleteHost(path: string | null): string {
        if (!path) return '';
        return path?.lastIndexOf(environment.baseFileUrl) === 0
            ? path.substring(environment.baseFileUrl.length + 1, path.length)
            : path;
    }

    /**
     * Set Uri Params
     * @param params
     * @returns
     */
    static setUriParams(params?: any): any {
        const helper = new URIHelper();
        return params ? `?${helper.obj2uri(params)}` : '';
    }

    /**
     * Cleans the URL by removing query parameters and fragments.
     * @param path type string or null
     * @returns type string
     */
    static cleanUrl(path?: string | null): string {
        if (!path) return '';

        return path.split(/[?#]/)[0];
    }

    /**
     * Clear Request Url
     * @param url
     * @returns type string
     */
    static clearRequestUrl(url: string): string {
        return url
            .replace(/\/(\d+)\//g, '/(\\d+)/') /* units/4/details => units/(\d+)/details */
            .replace(/\/(\d+)/g, ''); /* units/4 => units */
    }

    /**
     * Clear Request Path
     * @param url
     * @returns type string
     */
    static clearRequestPath(url: string): string {
        return url.replace(/\/\(\\d\+\)$/, ''); /* units/(\d+) => units */
    }

    /**
     * Clear Router Url
     * @param url
     * @returns type string
     */
    static clearRouterUrl(url: string): string {
        return url
            .replace(/\?.*/, '') /* units?a=1 => units */
            .replace(/;.*/, '') /* units;a=1 => units */
            .replace(/#.*/, '') /* units#a => units */
            .replace(/\/(\d+)/g, '/(\\d+)'); /* units/4 => units/(\d+) */
    }

    static noCache(url: string | null): string {
        if (!url) return '';

        if (url.includes('v=')) {
            return url;
        }

        if (url.includes('?')) {
            return `${url}&v=${new Date().getTime()}`;
        }

        return `${url}?v=${new Date().getTime()}`;
    }

    static isBase64(url: string | null | undefined): boolean {
        if (!url) return false;
        return url.includes('base64');
    }
}
