/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { mapToString, stringToMap } from '@shared/functions/map-process';
import { get, omit } from 'lodash-es';

@Injectable({
    providedIn: 'root',
})
export class InvianFiltersService {
    private readonly localStorageKey = 'filters';

    private _storedFiltersMap: Map<string, any> = new Map<string, any>();

    /**
     * Constructor
     */
    constructor() {
        const storedFilters = localStorage.getItem(this.localStorageKey);
        if (storedFilters) {
            this._storedFiltersMap = stringToMap(storedFilters);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get filters in localstorage by window.location.pathname
     * @param route type string, default: window.location.pathname
     * @returns filters type any | null
     */
    getAll<T = any>(route?: string): T | null {
        if (!route) route = BaseUrl.clearRouterUrl(window.location.pathname);
        return this._storedFiltersMap.get(route) ?? null;
    }

    /**
     * Get filters in localstorage by window.location.pathname
     * @param route : window.location.pathname
     * @returns any | null
     */
    getFiltersByRoute(route: string): any | null {
        return this._storedFiltersMap.get(route) ?? null;
    }

    /**
     * Get specific filter in localstorage by route and key
     * @param key type string
     * @param route type string, default: window.location.pathname
     * @returns filter type any | null
     */
    get<T = any>(key: string, route?: string): T | null {
        if (!route) route = BaseUrl.clearRouterUrl(window.location.pathname);
        return get(this._storedFiltersMap.get(route), key) ?? null;
    }

    /**
     * Get specific filter in localstorage by route and key
     * @param route : window.location.pathname
     * @param key : string
     * @returns any | null
     */
    getSpecificFilterByRoute<T = any>(route: string, key: string): T | null {
        const filters = this._storedFiltersMap.get(route);
        return get(filters, key) ?? null;
    }

    /**
     * Set filters to localstorage by route, replace existing filters
     * @param key : string
     * @param value : any
     * @param route type string, default: window.location.pathname
     */
    set<T = any>(key: string, value: T, route?: string): void {
        if (!route) route = BaseUrl.clearRouterUrl(window.location.pathname);
        const filters = this._storedFiltersMap.get(route) ?? {};
        filters[key] = value;
        this._storedFiltersMap.set(route, filters);
        localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
    }

    /**
     * Add filters to localstorage by route, merge with existing filters
     * @param route : window.location.pathname
     * @param params : any
     */
    addFiltersToRoute(route: string, params: any): void {
        this._storedFiltersMap.set(route, {
            ...this._storedFiltersMap.get(route),
            ...params,
        });
        localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
    }

    /**
     * Set filters to localstorage by route, replace existing filters
     * @param route : window.location.pathname
     * @param params : any
     */
    setFiltersToRoute(route: string, params: any): void {
        this._storedFiltersMap.set(route, params);
        localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
    }

    /**
     * Remove filters from localstorage by route
     * @param route : window.location.pathname
     */
    removeFiltersFromRoute(route: string): void {
        this._storedFiltersMap.delete(route);
        localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
    }

    /**
     * Remove specific filter from localstorage by route and key
     * @param key type string
     * @param route type string, default: window.location.pathname
     */
    remove(key: string, route?: string): void {
        if (!route) route = BaseUrl.clearRouterUrl(window.location.pathname);
        const filters = this._storedFiltersMap.get(route);
        if (filters) {
            delete filters[key];
            this._storedFiltersMap.set(route, filters);
            localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
        }
    }

    /**
     * Remove specific filter from localstorage by route and key
     */
    removeSpecificFilterFromRoute(route: string, keys: string[]): void {
        const filters = this._storedFiltersMap.get(route);
        if (filters) {
            const newFilters = omit(filters, keys);
            this._storedFiltersMap.set(route, newFilters);
            localStorage.setItem(this.localStorageKey, mapToString(this._storedFiltersMap));
        }
    }

    /**
     * Clear filters
     */
    clear(): void {
        const role = this.get('role', 'global');
        const rememberMe = this.get('rememberMe', 'global');

        this._storedFiltersMap.clear();

        this.set('role', role, 'global');
        this.set('rememberMe', rememberMe, 'global');
    }
}
