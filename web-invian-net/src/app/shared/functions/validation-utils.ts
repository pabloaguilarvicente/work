/* eslint-disable @typescript-eslint/no-explicit-any */
import { isEmpty, isNil } from 'lodash';

export function isFalsyOrEmpty(value: any): boolean {
    return isNil(value) || isEmpty(value) || !value;
}
