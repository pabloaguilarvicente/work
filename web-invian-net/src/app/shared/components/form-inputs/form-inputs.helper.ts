/* eslint-disable @typescript-eslint/no-explicit-any */
import { AbstractControl } from '@angular/forms';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { SettingsInputType } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { OpportunityFlowFormInput } from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { Observable, of } from 'rxjs';

/**
 * Determines if the input type is a file type
 * @param type : SettingsInputType - Type of the input
 * @returns boolean - True if the input type is a file type, false otherwise
 */
export function isFileType(type?: SettingsInputType): boolean {
    return (
        type === SettingsInputType.FILE ||
        type === SettingsInputType.IMAGE ||
        type === SettingsInputType.VIDEO ||
        type === SettingsInputType.AUDIO
    );
}

/**
 * Converts the value set in the input form to the value that the database needs.
 * @param value : null | string | number | boolean | string[] | number[] - Value to parse
 * @param inputType : SettingsInputType - Type of the input
 * @returns null | string | number | boolean | string[] | number[] - Parsed value
 */
export function parseInputValue(
    value: null | string | number | boolean | string[] | number[],
    inputType: SettingsInputType
): null | string | number | boolean | string[] | number[] {
    if (value === null) return value;

    switch (inputType) {
        case SettingsInputType.DATETIME:
            return Dates.format(new Date(value as string), DateFormat.DATETIME_01);
        case SettingsInputType.DATE:
            return Dates.format(new Date(value as string), DateFormat.DATE_01);
        case SettingsInputType.TIME:
            return value + ':00';
        case SettingsInputType.GPS:
            return (value as string).split(',').map((v: string) => Number(v));
        default:
            return value;
    }
}

export function getControlChanges(
    key: string,
    control: AbstractControl<any, any>,
    type: SettingsInputType,
    uploadCallback: any
): Observable<any> | null {
    const value = parseInputValue(control.value, type);

    if (value === null) {
        return of({
            opportunities_forms_inputs_id: Number(key),
            value: null,
        });
    }

    if (isFileType(type)) {
        if (control.value instanceof File) {
            const formData = new FormData();
            formData.append('file', control.value);

            return uploadCallback(Number(key), formData);
        }
    }

    return of({
        opportunities_forms_inputs_id: Number(key),
        value,
    });
}

/**
 *
 * @param controls : Record<string, AbstractControl<any, any>> - Form controls
 * @param input : Map<number, OpportunityFlowFormInput> - Form inputs
 * @param checkInvalid : boolean - Whether to check if the control is invalid
 * @param uploadCallback : any - Upload callback
 * @returns : Observable
 *
 */
export function getAllControlsChanges(
    controls: Record<string, AbstractControl<any, any>>,
    input: Map<number, OpportunityFlowFormInput>,
    checkInvalid: boolean,
    uploadCallback: any
): Observable<any>[] {
    return Object.keys(controls)
        .map((key) => {
            const type = input.get(Number(key))?.input.type || SettingsInputType.TEXT;

            if (!controls[key].dirty && !controls[key].touched) return null;

            if (checkInvalid && controls[key].invalid) return null;
            return getControlChanges(key, controls[key], type, uploadCallback);
        })
        .filter((v) => v !== null) as Observable<any>[];
}
