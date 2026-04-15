/* eslint-disable @typescript-eslint/no-explicit-any */
import { Navigation } from '@core/navigation/navigation.types';
import { FuseNavigationItem } from '@fuse/components/navigation';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { ExcludeRule } from '@modules/pages/error/errors/errors.model';
import { chain } from 'lodash';
import { cloneDeep } from 'lodash-es';

export interface NavigationItemRequest {
    id: number;
    name: string;
    translate: string;
    type: 'group' | 'collapsable' | 'item' | 'internal';
    icon: string | null;
    url: string | null;
    parent_id: number | null;
    position: number;
    resources?: Resource[];
}

export interface Resource {
    path: string;
    allowed_actions: ResourceType[];
}

export type ResourceType = 'read' | 'create' | 'update' | 'delete';

export interface NavigationItem {
    id: string;
    title: string;
    subtitle: string | null;
    type: 'group' | 'collapsable' | 'basic' | 'internal';
    icon: string | null;
    link: string | null;
    parent_id: string | null;
    position: number;
    resources?: Permission[];
}

export interface Permission {
    path: string;
    allowed_actions: Methods[];
}

export type Methods = 'get' | 'post' | 'put' | 'delete';

export function convertToNavigationItems(items: any[], parentId: string | null = null, position = 0): NavigationItem[] {
    const result: NavigationItem[] = [];

    for (const item of items) {
        const navigationItem: NavigationItem = {
            id: item.id,
            title: item.title,
            subtitle: item.subtitle || null,
            type: item.type,
            icon: item.icon || null,
            link: item.link || null,
            parent_id: parentId,
            position: position,
        };

        result.push(navigationItem);

        if (item.children) {
            result.push(...convertToNavigationItems(item.children, item.id, 0));
        }

        position++;
    }

    return result;
}

export function formatNavigationItems(items: NavigationItemRequest[]): NavigationItem[] {
    const result: NavigationItem[] = [];

    items.forEach((item) => {
        const navigationItem: NavigationItem = {
            id: item.id.toString(),
            title: item.translate,
            subtitle: null,
            type: item.type === 'item' ? 'basic' : item.type,
            icon: item.icon || null,
            link: item.url || null,
            parent_id: item.parent_id?.toString() || null,
            position: item.position,
        };

        if (item.resources) {
            navigationItem.resources = item.resources.map((resource) => {
                return {
                    path: '/' + resource.path,
                    allowed_actions: resource.allowed_actions.map((method) => {
                        switch (method) {
                            case 'read':
                                return 'get';
                            case 'create':
                                return 'post';
                            case 'update':
                                return 'put';
                            case 'delete':
                                return 'delete';
                        }
                    }),
                };
            });
        }

        result.push(navigationItem);
    });

    return result;
}

/**
 * Create nested navigation items
 * @param items
 * @param parentId
 * @returns type FuseNavigationItem
 */
export function createNestedNavigationItems(
    items: NavigationItem[],
    parentId: string | null = null
): FuseNavigationItem[] {
    return chain(items)
        .sortBy('position')
        .sortBy('parent_id')
        .filter((item) => item.parent_id === parentId)
        .map((item) => {
            const newItem = createNestedNavigationItems(items, item.id);
            return {
                ...item,
                children: newItem.length ? newItem : null,
            };
        })
        .value() as FuseNavigationItem[];
}

/**
 * Convert navigation items to FuseNavigationItem
 * @param items
 * @returns type Navigation
 */
export function navigation(items: FuseNavigationItem[], only_groups: boolean): Navigation {
    if (only_groups) {
        items = items.filter((item) => item.type === 'group');
    }

    const compactNavigation: FuseNavigationItem[] = items.map((item) => {
        return {
            id: item.id,
            title: item.title,
            tooltip: item.title,
            type: item.type === 'group' ? 'aside' : item.type,
            icon: item.icon,
            link: item.link,
            children: item.children,
        };
    });
    const futuristicNavigation: FuseNavigationItem[] = items.map((item) => {
        return {
            id: item.id,
            title: item.title,
            type: item.type,
            icon: item.type === 'basic' ? item.icon : undefined,
            link: item.link,
            children: item.children,
        };
    });
    const horizontalNavigation: FuseNavigationItem[] = items.map((item) => {
        return {
            id: item.id,
            title: item.title,
            type: item.type,
            icon: item.icon,
            link: item.link,
            children: item.children,
        };
    });

    return {
        default: cloneDeep(items),
        compact: cloneDeep(compactNavigation),
        futuristic: cloneDeep(futuristicNavigation),
        horizontal: cloneDeep(horizontalNavigation),
    };
}

export function isResourceAllowed(
    navigation: NavigationItem[],
    routerUrl: string,
    requestUrlPathname: string,
    method: Methods,
    isProduction: boolean
): boolean {
    if (isProduction) {
        return chain(navigation)
            .filter('resources')
            .reduce((acc: Permission[], { resources }) => [...acc, ...(resources ?? [])], [])
            .orderBy('path')
            .map((item) => ({ ...item, path: BaseUrl.clearRequestPath(item.path) }))
            .filter(['path', BaseUrl.clearRequestUrl(requestUrlPathname)])
            .reduce((acc: Methods[], { allowed_actions }) => [...acc, ...(allowed_actions ?? [])], [])
            .uniq()
            .includes(method)
            .value();
    }

    return chain(navigation)
        .filter('resources')
        .find(['link', BaseUrl.clearRouterUrl(routerUrl)])
        .get('resources')
        .map((item) => ({ ...item, path: BaseUrl.clearRequestPath(item.path) }))
        .find(['path', BaseUrl.clearRequestUrl(requestUrlPathname)])
        .get('allowed_actions')
        .includes(method)
        .value();
}

export function isResourceExcluded(
    exclusionRules: ExcludeRule[],
    routerUrl: string,
    requestUrlPathname: string,
    method: Methods,
    errorStatusCode?: number
): boolean {
    return exclusionRules.some((rule) => {
        return [
            () => !rule.path || rule.path === BaseUrl.clearRouterUrl(routerUrl),
            () => !rule.paths || rule.paths.includes(BaseUrl.clearRouterUrl(routerUrl)),
            () => !rule.request || rule.request === BaseUrl.clearRequestUrl(requestUrlPathname),
            () => !rule.requests || rule.requests.includes(BaseUrl.clearRequestUrl(requestUrlPathname)),
            () => !rule.methods || rule.methods.includes(method),
            () => !rule.errors || !errorStatusCode || rule.errors.includes(errorStatusCode),
        ].every((condition) => condition());
    });
}
