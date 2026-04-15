import {
    compactNavigation,
    defaultNavigation,
    futuristicNavigation,
    horizontalNavigation,
} from '@core/navigation/navigation';
import { FuseNavigationItem } from '@fuse/components/navigation';
import { cloneDeep } from 'lodash-es';

export interface Navigation {
    compact: FuseNavigationItem[];
    default: FuseNavigationItem[];
    futuristic: FuseNavigationItem[];
    horizontal: FuseNavigationItem[];
}

export const navigation = () => {
    const _defaultNavigation: FuseNavigationItem[] = defaultNavigation;
    const _compactNavigation: FuseNavigationItem[] = compactNavigation;
    const _futuristicNavigation: FuseNavigationItem[] = futuristicNavigation;
    const _horizontalNavigation: FuseNavigationItem[] = horizontalNavigation;

    // Fill compact navigation children using the default navigation
    _compactNavigation.forEach((compactNavItem) => {
        _defaultNavigation.forEach((defaultNavItem) => {
            if (defaultNavItem.id === compactNavItem.id) {
                compactNavItem.children = cloneDeep(defaultNavItem.children);
            }
        });
    });

    // Fill futuristic navigation children using the default navigation
    _futuristicNavigation.forEach((futuristicNavItem) => {
        _defaultNavigation.forEach((defaultNavItem) => {
            if (defaultNavItem.id === futuristicNavItem.id) {
                futuristicNavItem.children = cloneDeep(defaultNavItem.children);
            }
        });
    });

    // Fill horizontal navigation children using the default navigation
    _horizontalNavigation.forEach((horizontalNavItem) => {
        _defaultNavigation.forEach((defaultNavItem) => {
            if (defaultNavItem.id === horizontalNavItem.id) {
                horizontalNavItem.children = cloneDeep(defaultNavItem.children);
            }
        });
    });

    // Return the response
    return {
        default: cloneDeep(_defaultNavigation),
        compact: cloneDeep(_compactNavigation),
        futuristic: cloneDeep(_futuristicNavigation),
        horizontal: cloneDeep(_horizontalNavigation),
    } as Navigation;
};
