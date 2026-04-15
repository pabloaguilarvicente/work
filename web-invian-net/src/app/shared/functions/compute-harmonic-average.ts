/**
 * Computes the harmonic average of an array of numbers.
 *
 * The harmonic average is the reciprocal of the arithmetic mean of the reciprocals of the given values.
 *
 * @param values - An array of numbers for which the harmonic average is to be computed.
 * @returns The harmonic average of the input values. If the sum of the reciprocals is zero, returns 1.
 */
export function computeHarmonicAverage(values: number[]): number {
    const sum = values.reduce((acc, value) => acc + 1 / value, 0);

    if (sum === 0 || isNaN(sum) || !isFinite(sum)) {
        return 1;
    }
    return values.length / sum;
}
