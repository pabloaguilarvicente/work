export function isColor(color: string): boolean {
    return /^#[0-9A-F]{6}$/i.test(color);
}

/**
 * Returns a contrasting color (either black or white) based on the given hex color.
 * @param hexColor - The hexadecimal color input (e.g. "#FF5733").
 * @returns The contrasting color ("#000000" for black, "#FFFFFF" for white).
 */
export function getContrastingColor(hexColor: string): string {
    // Remove the hash symbol if present
    const cleanHex = hexColor.replace('#', '');

    // Parse the hex color to RGB components
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    // Calculate the relative brightness of the color
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;

    // Return black or white depending on brightness level
    return brightness > 128 ? '#000000' : '#FFFFFF';
}

/**
 * Array of predefined colors.
 * These colors can be used for various purposes, such as charting
 */
export const COLORS: string[] = [
    '#008FFB',
    '#00E396',
    '#FEB019',
    '#FF4560',
    '#775DD0',
    '#3f51b5',
    '#03a9f4',
    '#4caf50',
    '#f9ce1d',
    '#FF9800',
    '#33b2df',
    '#546E7A',
    '#d4526e',
    '#13d8aa',
    '#A5978B',
    '#4ecdc4',
    '#c7f464',
    '#81D4FA',
    '#546E7A',
    '#fd6a6a',
    '#2b908f',
    '#f9a3a4',
    '#90ee7e',
    '#fa4443',
    '#69d2e7',
    '#449DD1',
    '#F86624',
    '#EA3546',
    '#662E9B',
    '#C5D86D',
    '#D7263D',
    '#1B998B',
    '#2E294E',
    '#F46036',
    '#E2C044',
    '#662E9B',
    '#F86624',
    '#F9C80E',
    '#EA3546',
    '#43BCCD',
    '#5C4742',
    '#A5978B',
    '#8D5B4C',
    '#5A2A27',
    '#C4BBAF',
    '#A300D6',
    '#7D02EB',
    '#5653FE',
    '#2983FF',
    '#00B1F2',
];

export interface ColorConfig {
    mode: 'light' | 'dark';
    saturation?: number; // 0: unsaturated, 1: fully saturated
    seed?: number;
}

export function generateRandomColor(config: ColorConfig): string {
    // Function to create a pseudo-random number generator from a seed
    function seededRandom(seed: number): number {
        const x = Math.sin(seed) * 10000;
        return x - Math.floor(x);
    }

    // Generate a hue from the seed
    const randomSeed = config.seed ?? Date.now(); // Default to current time if no seed provided
    const randomValue = seededRandom(randomSeed);

    // Set lightness based on mode
    const lightness = config.mode === 'light' ? 0.8 : 0.3; // Light mode = lighter, Dark mode = darker
    const saturation = config.saturation ?? 0.5; // Default saturation

    // Use the seeded random number to generate a hue (0 to 360)
    const hue = randomValue * 360;

    // Convert HSL to RGB
    const hslToRgb = (h: number, s: number, l: number): string => {
        let r: number, g: number, b: number;

        if (s === 0) {
            r = g = b = l; // Achromatic (gray)
        } else {
            const hue2rgb = (p: number, q: number, t: number): number => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }

        return `#${Math.round(r * 255)
            .toString(16)
            .padStart(2, '0')}${Math.round(g * 255)
            .toString(16)
            .padStart(2, '0')}${Math.round(b * 255)
            .toString(16)
            .padStart(2, '0')}`;
    };

    // Generate color in HSL and convert to RGB
    return hslToRgb(hue / 360, saturation, lightness);
}
