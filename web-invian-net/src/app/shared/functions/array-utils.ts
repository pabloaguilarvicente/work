/* eslint-disable @typescript-eslint/no-explicit-any */
export function padWith(array: any[], requiredLength: number, position: 'left' | 'right' = 'left', value?: any): any[] {
    const diff = requiredLength - array.length;

    let fillValue = value;
    if (fillValue === undefined) {
        if (typeof array[0] === 'string') fillValue = '';
        if (typeof array[0] === 'number') fillValue = 0;
        if (typeof array[0] === 'boolean') fillValue = false;
        fillValue = array[0];
    }

    const zeros = new Array(diff).fill(fillValue);
    if (position === 'left') return [...zeros, ...array];
    return [...array, ...zeros];
}
/**
 * Add 0s to the left or right of the array until the total length is reached
 * @param array : number[] - Array to pad
 * @param total : number - Total length required
 * @param position : 'left' | 'right' - Position to put the zeros
 * @returns
 */
export function padWithZeros(array: number[], total: number, position: 'left' | 'right' = 'left'): number[] {
    return padWith(array, total, position, 0);
}

export function toPayload(array?: any[]): any[] | undefined {
    return array && array.length > 0 ? array : undefined;
}
