/* eslint-disable @typescript-eslint/no-explicit-any */

export interface SimpleModel {
    id?: number;
    name?: string;
    description?: string;
    created_at?: string;
    created_by?: number;
    updated_at?: string;
    updated_by?: number;
}

export interface BasicSelector<T = any> {
    label: string;
    value: T;
}

export interface MinMax {
    min: number;
    max: number;
}

export interface StepHandler {
    currentStep: string;
    direction: 'back' | 'next';
}
export interface FromTo<T> {
    from: T;
    to: T;
}

export declare class Range<D> {
    /* The start date of the range. */
    start: D;
    /* The end date of the range. */
    end: D;

    /**
     * Ensures that objects with a `start` and `end` property can't be assigned to a variable that
     * expects a `DateRange`
     */
    constructor(
        /* The start date of the range. */
        start: D,
        /* The end date of the range. */
        end: D
    );
}
