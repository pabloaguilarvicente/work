import { Pipe, PipeTransform } from '@angular/core';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { isNil } from 'lodash-es';

/**
 * Interface for NumbersOptions
 * withUnit: boolean - if true, it will return the value with unit (K, M, B)
 *
 */
interface NumbersOptions {
    withUnit?: boolean;
    truncate?: boolean;
}

@Pipe({
    name: 'numbers',
    standalone: true,
})
export class InvianNumbersPipe implements PipeTransform {
    /**
     *
     * @param value type string | number | null
     * @param options type { withUnit: boolean }
     *
     * @returns type string
     */
    transform(value: string | number | null, options?: NumbersOptions): string {
        if (isNil(value) || !isFinite(Number(value))) return '';

        if (options?.truncate) {
            return Math.trunc(Number(value)).toString();
        }

        if (options?.withUnit) {
            return Numbers.formatWithUnit(value);
        }

        return Numbers.format(value);
    }
}
