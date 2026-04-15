/* eslint-disable @typescript-eslint/no-explicit-any */
import { get, isArray, isEqual, isPlainObject, keys, union } from 'lodash-es';

/**
 * Transforms a Map<string, any> to stringified Map<string, any>
 * @param map : Map<string, any> - Map<string, any> to be stringified
 * @returns string - JSON stringified Map<string, any>
 */
export function mapToString(map: Map<string, any>): string {
    return JSON.stringify(Object.fromEntries(map));
}

/**
 * Transforms a stringified Map<string, any> to Map<string, any>
 * @param string : string - JSON stringified Map<string, any>
 * @returns  Map<string, any>
 */
export function stringToMap(string: string): Map<string, any> {
    return new Map(Object.entries(JSON.parse(string)));
}

export function objectToMap(object: Record<any, any>): Map<any, any> {
    return new Map(Object.entries(object));
}

/**
 * Adds an item to the value array associated with the specified key in a Map.
 * If the key already exists in the Map, the item is appended to the existing value array.
 * If the key does not exist, a new entry is created with the key and the item as the value array.
 *
 * **Note:** This method mutates `map`.
 * @param map - The Map to add the item to.
 * @param key - The key associated with the value array.
 * @param value - The item to add to the value array.
 */
export function setInMapArray(map: Map<any, any[]>, key: any, value: any): void {
    if (map.has(key)) {
        const previousValues = map.get(key);
        if (!isArray(previousValues)) return;

        map.set(key, [...previousValues, value]);
    } else {
        map.set(key, [value]);
    }
}

/**
 * Pick many values from a Map by an array of keys.
 * @param map : Map<any, any> - Map to get values from
 * @param keys : any[] - Keys to get values for
 * @param by : any - Key to get values by
 * @returns : any[] - Values from the map
 */
export function getValuesFromMap(map: Map<any, any>, keys: any[], by?: any): any[] {
    return keys.map((key) => map.get(by ? get(key, by) : key)).filter((value) => value !== undefined);
}

export function mapDiff<K, V>(map1: Map<K, V>, map2: Map<K, V>): Map<K, V[]> {
    const mapA = map1.size > map2.size ? map1 : map2;
    const mapB = map1.size > map2.size ? map2 : map1;

    const result = new Map<K, V[]>();
    for (const [key, val] of mapA.entries()) {
        if (!mapB.has(key) || !isEqual(mapB.get(key), val)) {
            result.set(key, [map1.get(key)!, map2.get(key)!]);
        }
    }
    return result;
}

/**
 * Retrieves a map with the differences between two objects.
 * @param obj1 : Object - First object to compare
 * @param obj2 : Object - Second object to compare
 * @param path : string[] - Path to check, if empty, it will check every path. Example ['key', 'innerKey],
 * will search differences only on the path key.innerKey
 * @returns : Map<string, [any, any]> - Map of differences
 */
export function objectDiff(obj1: any, obj2: any, path: string[] = []): Map<string, [any, any]> {
    const diffs = new Map<string, [any, any]>();
    const allKeys = union(keys(obj1), keys(obj2));

    for (const key of allKeys) {
        const val1 = obj1?.[key];
        const val2 = obj2?.[key];
        const currentPath = [...path, key];
        const pathStr = currentPath.join('.');

        const isBothObjects = isPlainObject(val1) && isPlainObject(val2);

        if (isBothObjects) {
            const childDiffs = objectDiff(val1, val2, currentPath);
            for (const [k, v] of childDiffs.entries()) {
                diffs.set(k, v);
            }
        } else if (!isEqual(val1, val2)) {
            diffs.set(pathStr, [val1, val2]);
        }
    }

    return diffs;
}

export function mergeRecords<T, U>(
    r1: Record<string, T>,
    r2: Record<string, U>
): Record<string, [T | undefined, U | undefined]> {
    const keys = new Set([...Object.keys(r1), ...Object.keys(r2)]);
    const result: Record<string, [T | undefined, U | undefined]> = {};

    keys.forEach((key) => {
        result[key] = [r1[key], r2[key]];
    });

    return result;
}

export function differenceMatchPaths(map: Map<any, any>, paths: string[]): boolean {
    const keys = Array.from(map.keys());

    return paths.some((pattern) => {
        let extraCheck = null;
        if (pattern.endsWith('.*')) {
            extraCheck = pattern.slice(0, -2);
        }

        const regexStr = '^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '[^.]+') + '$';
        const regex = new RegExp(regexStr);

        return keys.some((k) => regex.test(k) || (extraCheck && k === extraCheck));
    });
}

export function mergeMaps<K, V>(map1: Map<K, V>, map2: Map<K, V>): Map<K, [V | undefined, V | undefined]> {
    const result = new Map<K, [V | undefined, V | undefined]>();
    const keys = new Set([...map1.keys(), ...map2.keys()]);

    for (const key of keys) {
        result.set(key, [map1.get(key), map2.get(key)]);
    }

    return result;
}
