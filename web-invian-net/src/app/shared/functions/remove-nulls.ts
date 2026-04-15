/* eslint-disable @typescript-eslint/no-explicit-any */
import { isNil, isPlainObject, omitBy } from 'lodash-es';

/**
 * Remove null or undefined properties from an object
 * @param obj The object to remove null or undefined properties from
 * @returns The object without null or undefined properties
 */
export function removeNulls(obj: any): any {
    // If the object is null or undefined, return it
    if (isNil(obj)) return obj;

    return omitBy(obj, (value: any) => {
        // If the value is an object, apply the function recursively
        if (isPlainObject(value)) {
            return removeNulls(value);
        }
        // Return true to remove null or undefined properties
        return isNil(value);
    });
}
