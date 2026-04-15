/**
 * Generate a random number
 * @returns {number} A random number
 */
export function randomId(): number {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0];
}
