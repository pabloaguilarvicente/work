/* eslint-disable @typescript-eslint/no-explicit-any */
import { Pipe, PipeTransform } from '@angular/core';
import { isMap } from 'lodash-es';

@Pipe({
    name: 'mapToArray',
    standalone: true,
})
export class InvianMapToArrayPipe implements PipeTransform {
    transform(value: Map<any, any> | Record<string, any>, only?: 'keys' | 'values'): any[] {
        if (isMap(value)) {
            switch (only) {
                case 'keys':
                    return Array.from(value.keys());
                case 'values':
                    return Array.from(value.values());
                default:
                    return Array.from(value.entries());
            }
        } else if (typeof value === 'object') {
            switch (only) {
                case 'keys':
                    return Object.keys(value);
                case 'values':
                    return Object.values(value);
                default:
                    return Object.entries(value);
            }
        }
        return [];
    }
}
