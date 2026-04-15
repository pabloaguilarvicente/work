/* eslint-disable @typescript-eslint/no-explicit-any */
import { Pipe, PipeTransform } from '@angular/core';
import { PipeCallback } from '@invian/pipes/callback/callback.models';

@Pipe({
    name: 'callback',
    standalone: true,
})
export class InvianCallbackPipe implements PipeTransform {
    /**
     * pipe allows clean component specific transformation of value without having to create a seperate pipe
     * for each set of transformation logic to improve performance. also useful for when same logic needed in template and component.ts
     * @param value the value to transform
     * @param callback the transformation function to run on value
     * @param config optionally accept configuration object that can be passed to callback function when it runs.
     * useful if callback passed needs more data than just the value
     * @example
     * // if we were to run this callback directly in the template performance would suffer.
     * {{ 'hello' | callback : (value) => value + ' world' }}
     */
    transform(value: any | any[], callback: PipeCallback): any {
        // check that parameters exist
        if (!value || !callback) {
            return '';
        }
        // if value is an array, spread into callback arguments
        if (Array.isArray(value)) {
            return callback(...value);
        }
        return callback(value);
    }
}
