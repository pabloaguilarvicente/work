/* eslint-disable @typescript-eslint/no-unused-vars */
import chroma from 'chroma-js';
import { isPlainObject, isString, mergeWith, pick } from 'lodash-es';

export interface Palette {
    50: string | null;
    100: string | null;
    200: string | null;
    300: string | null;
    400: string | null;
    500: string | null;
    600: string | null;
    700: string | null;
    800: string | null;
    900: string | null;
    950: string | null;
}

/**
 *
 * @param config type string
 * @returns type [Palette, Palette]
 */
export function generatePalette(config: string): [Palette, Palette] {
    // Prepare an empty palette
    const palette: Palette = {
        50: null,
        100: null,
        200: null,
        300: null,
        400: null,
        500: null,
        600: null,
        700: null,
        800: null,
        900: null,
        950: null,
    };

    // If a single color is provided,
    // assign it to the 500
    if (isString(config)) {
        palette[500] = chroma.valid(config) ? config : null;
    }

    // If a partial palette is provided,
    // assign the values
    if (isPlainObject(config)) {
        if (!chroma.valid(config[500])) {
            throw new Error(
                'You must have a 500 hue in your palette configuration! Make sure the main color of your palette is marked as 500.'
            );
        }

        // Remove everything that is not a hue/color entry
        config = pick(config, Object.keys(palette));

        // Merge the values
        mergeWith(palette, config, (objValue, srcValue) => (chroma.valid(srcValue) ? srcValue : null));
    }

    // Prepare the colors array
    const colors = Object.values(palette).filter((color) => color);

    // Generate a very dark and a very light versions of the
    // default color to use them as the boundary colors rather
    // than using pure white and pure black. This will stop
    // in between colors' hue values to slipping into the grays.
    colors.unshift(
        chroma
            .scale(['white', palette[500] as string])
            .domain([0, 1])
            .mode('lrgb')
            .colors(50)[1]
    );
    colors.push(
        chroma
            .scale(['black', palette[500] as string])
            .domain([0, 1])
            .mode('lrgb')
            .colors(10)[1]
    );

    // Prepare the domains array
    const domain = [
        0,
        ...Object.entries(palette)
            .filter(([key, value]) => value)
            .map(([key]) => parseInt(key) / 1000),
        1,
    ];

    // Generate the color scale
    const scale = chroma.scale(colors).domain(domain).mode('lrgb');

    // Build and return the final palette
    return [
        {
            50: scale(0.05).hex(),
            100: scale(0.1).hex(),
            200: scale(0.2).hex(),
            300: scale(0.3).hex(),
            400: scale(0.4).hex(),
            500: scale(0.5).hex(),
            600: scale(0.6).hex(),
            700: scale(0.7).hex(),
            800: scale(0.8).hex(),
            900: scale(0.9).hex(),
            950: scale(0.95).hex(),
        },
        {
            50: scale(0.05).rgb().join(', '),
            100: scale(0.1).rgb().join(', '),
            200: scale(0.2).rgb().join(', '),
            300: scale(0.3).rgb().join(', '),
            400: scale(0.4).rgb().join(', '),
            500: scale(0.5).rgb().join(', '),
            600: scale(0.6).rgb().join(', '),
            700: scale(0.7).rgb().join(', '),
            800: scale(0.8).rgb().join(', '),
            900: scale(0.9).rgb().join(', '),
            950: scale(0.95).rgb().join(', '),
        },
    ];
}
