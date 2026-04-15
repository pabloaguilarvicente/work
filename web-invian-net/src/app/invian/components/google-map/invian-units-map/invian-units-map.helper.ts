/* eslint-disable @typescript-eslint/no-explicit-any */
import { get } from 'lodash-es';

export function groupBySorted(elements: any[], key: string): Map<string, any[]> {
    const map = new Map<string, any[]>();
    elements.forEach((element) => {
        const value = get(element, key);
        const collection = map.get(value);
        if (!collection) {
            map.set(value, [element]);
        } else {
            collection.push(element);
        }
    });
    return map;
}
