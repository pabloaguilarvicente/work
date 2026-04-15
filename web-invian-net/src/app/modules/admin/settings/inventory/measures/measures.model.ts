import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';

export const measuresData = [
    {
        id: 'in',
        name: 'measures.inches',
    },
    {
        id: 'm',
        name: 'measures.meters',
    },
    {
        id: 'cm',
        name: 'measures.centimeters',
    },
    {
        id: 'mm',
        name: 'measures.millimeters',
    },
    {
        id: 'ft',
        name: 'measures.feet',
    },
];

export const aspectRatiosData = [
    '1:1',
    '1:2',
    '1:3',
    '1:5',
    '1:6',
    '2:1',
    '2:3',
    '2:7',
    '3:1',
    '3:2',
    '3:4',
    '3:8',
    '3:10',
    '3:12',
    '4:3',
    '4:5',
    '5:1',
    '5:4',
    '6:1',
    '6:19',
    '7:2',
    '7:25',
    '8:3',
    '9:14',
    '9:16',
    '9:20',
    '9:21',
    '9:32',
    '9:48',
    '10:3',
    '12:3',
    '14:9',
    '16:9',
    '19:6',
    '20:9',
    '21:9',
    '25:7',
    '32:9',
    '48:9',
];

/**
 * Transform width and height of a measure object to pixels considering a base
 * value and conserving the aspect ratio
 * @param measure : Measure - Object with width and height to be transformed
 * @param measureBase : number - Base value to be used in the transformation
 * @returns
 */
export function transformMeasure2Pixels(
    measure: Pick<Measure, 'id' | 'width' | 'height' | 'unit'>,
    measureBase = 400
): Pick<Measure, 'id' | 'width' | 'height' | 'unit'> {
    if (!measure.width || !measure.height) return measure;

    const realWidth = Number(measure.width);
    const realHeight = Number(measure.height);

    if (isNaN(realWidth) || isNaN(realHeight) || realWidth === 0 || realHeight === 0) {
        return measure;
    }

    if (realWidth > realHeight) {
        return {
            ...measure,
            width: measureBase,
            height: (measureBase * realHeight) / realWidth,
        };
    } else {
        return {
            ...measure,
            width: (measureBase * realWidth) / realHeight,
            height: measureBase,
        };
    }
}

export interface Measure {
    id: number;
    width: number;
    height: number;
    unit: string;
    raw: string;
    type_unit: UnitType;
    aspect_ratio: `${number}:${number}`;
    area: number;
}

export interface MeasureRequest {
    types_units_id: number;
    unit: string;
    width: number;
    height: number;
    aspect_ratio: `${number}:${number}`;
}
