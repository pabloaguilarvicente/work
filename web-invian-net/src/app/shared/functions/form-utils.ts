/* eslint-disable @typescript-eslint/no-explicit-any */
import { AbstractControl, FormArray, FormControl, FormGroup, ValidatorFn } from '@angular/forms';
import { cloneDeep } from 'lodash-es';

export function getDirtyValues(form: FormGroup): any {
    const dirtyValues: any = {};

    Object.keys(form.controls).forEach((key) => {
        const control = form.controls[key];

        if (control instanceof FormControl) {
            if (control.dirty) {
                dirtyValues[key] = control.value;
            }
        } else if (control instanceof FormGroup) {
            const nestedDirty = getDirtyValues(control);
            if (nestedDirty && Object.keys(nestedDirty).length > 0) {
                dirtyValues[key] = nestedDirty;
            }
        } else if (control instanceof FormArray) {
            const dirtyArray = control.controls
                .map((c) => {
                    if (c instanceof FormControl && c.dirty) {
                        return c.value;
                    } else if (c instanceof FormGroup) {
                        return getDirtyValues(c);
                    }
                    return undefined;
                })
                .filter((v) => v !== undefined);

            if (dirtyArray.length > 0) {
                dirtyValues[key] = dirtyArray;
            }
        }
    });

    return dirtyValues;
}

/**
 * This method is used to clone a FormGroup.
 * Keep the same structure of the formGroup and the values of the formGroup.
 * Don't keep the value changes subscriptions
 *
 * @param formGroup : FormGroup - FormGroup to be cloned
 * @returns : FormGroup - Cloned FormGroup
 */
export function cloneFormGroup(formGroup: FormGroup): FormGroup {
    const clonedValue = cloneDeep(formGroup.getRawValue());
    const clonedControls: Record<string, FormControl> = {};

    Object.keys(clonedValue).forEach((key) => {
        const control = formGroup.get(key) as FormControl;
        clonedControls[key] = new FormControl(clonedValue[key], control.validator, control.asyncValidator);
    });

    return new FormGroup(clonedControls, formGroup.validator, formGroup.asyncValidator);
}

/**
 * Prints in the console the invalid controls of a FormGroup
 * @param formGroup : FormGroup - FormGroup to be cloned
 * @param parentPath : string - Parent path of the formGroup
 */
export function findInvalidControls(formGroup: FormGroup, parentPath = ''): void {
    Object.keys(formGroup.controls).forEach((key) => {
        const control = formGroup.get(key);
        const controlPath = parentPath ? `${parentPath}.${key}` : key;

        if (control instanceof FormGroup) {
            // Si el control es un FormGroup, aplicar la función recursivamente
            if (control.invalid) {
                console.error(`Invalid FORM GROUP at path: ${controlPath}. Error: ${JSON.stringify(control.errors)} `);
            }
            findInvalidControls(control, controlPath);
        } else if (control && control.invalid) {
            console.error(`Invalid CONTROL at path: ${controlPath}. Error: ${JSON.stringify(control.errors)} `);
        }
    });
}

export function getInvalidControls(formGroup: FormGroup, parentPath = ''): Record<string, any> {
    const errors: Record<string, any> = {};

    Object.keys(formGroup.controls).forEach((key) => {
        const control = formGroup.get(key);
        const controlPath = parentPath ? `${parentPath}.${key}` : key;

        if (control instanceof FormGroup) {
            if (control.invalid && control.errors) {
                errors[controlPath] = control.errors;
            }
            const nestedErrors = getInvalidControls(control, controlPath);
            Object.assign(errors, nestedErrors);
        }

        if (control && control.invalid && control.errors) {
            errors[controlPath] = control.errors;
        }
    });

    return errors;
}

export function getValidators(control: AbstractControl | null): string[] {
    if (!control?.validator) return [];

    const validatorFns: ValidatorFn[] = control.validator ? [control.validator] : [];

    return validatorFns.map((fn) => fn.name || fn.toString());
}

export function debugNestedFormGroup(form: FormGroup, name = 'root'): FormGroup {
    // Create proxy for the main FormGroup
    const proxiedForm = createFormGroupProxy(form, name);

    // 2. Procesar controles anidados recursivamente
    Object.keys(form.controls).forEach((key) => {
        const control = form.get(key);
        const fullPath = `${name}.${key}`;

        if (control instanceof FormGroup) {
            const debuggedNestedGroup = debugNestedFormGroup(control, fullPath);
            form.setControl(key, debuggedNestedGroup);

            // Agregar debuggeo para valueChanges del subgroup
            debuggedNestedGroup.valueChanges.subscribe((value) => {
                console.error(`🔍 [${fullPath}] valueChanges:`, value);
            });
        } else if (control instanceof FormArray) {
            form.setControl(key, debugFormArray(control, fullPath));
        } else if (control instanceof FormControl) {
            form.setControl(key, debugFormControl(control, fullPath));
        }
    });

    return proxiedForm;
}

function createFormGroupProxy(form: FormGroup, path: string): FormGroup {
    const methodsToDebug = ['setValue', 'patchValue', 'reset', 'addControl', 'removeControl', 'setControl'];

    return new Proxy(form, {
        get(target: FormGroup, prop: string) {
            if (methodsToDebug.includes(prop)) {
                return function (...args: any[]) {
                    console.group(`🛠️ FormGroup [${path}] - ${prop}`);
                    console.error('Arguments:', args);
                    console.trace('Stack trace:');
                    console.groupEnd();

                    return (target as any)[prop].apply(target, args);
                };
            }
            return (target as any)[prop];
        },
    });
}

function debugFormArray(formArray: FormArray, path: string): FormArray {
    // Store original methods
    const originalMethods = {
        push: formArray.push.bind(formArray),
        insert: formArray.insert.bind(formArray),
        removeAt: formArray.removeAt.bind(formArray),
        setValue: formArray.setValue.bind(formArray),
        patchValue: formArray.patchValue.bind(formArray),
        reset: formArray.reset.bind(formArray),
        at: formArray.at.bind(formArray),
        clear: formArray.clear.bind(formArray),
    };

    // Override push method
    formArray.push = function (control: AbstractControl, options?: { emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - push:`, control);
        return originalMethods.push(control, options);
    };

    // Override insert method
    formArray.insert = function (index: number, control: AbstractControl, options?: { emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - insert at ${index}:`, control);
        return originalMethods.insert(index, control, options);
    };

    // Override removeAt method
    formArray.removeAt = function (index: number, options?: { emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - remove at ${index}`);
        return originalMethods.removeAt(index, options);
    };

    // Override setValue method
    formArray.setValue = function (value: any[], options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - setValue:`, value);
        return originalMethods.setValue(value, options);
    };

    // Override patchValue method
    formArray.patchValue = function (value: any[], options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - patchValue:`, value);
        return originalMethods.patchValue(value, options);
    };

    // Override reset method
    formArray.reset = function (value?: any, options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`📦 FormArray [${path}] - reset:`, value);
        return originalMethods.reset(value, options);
    };

    // Override at method
    formArray.at = function (index: number) {
        console.error(`📦 FormArray [${path}] - access at ${index}`);
        return originalMethods.at(index);
    };

    // Override clear method
    formArray.clear = function () {
        console.error(`📦 FormArray [${path}] - clear`);
        return originalMethods.clear();
    };

    return formArray;
}

function debugFormControl(control: FormControl, path: string): FormControl {
    // Store original methods
    const originalMethods = {
        setValue: control.setValue.bind(control),
        patchValue: control.patchValue.bind(control),
        reset: control.reset.bind(control),
        registerOnChange: control.registerOnChange.bind(control),
        registerOnDisabledChange: control.registerOnDisabledChange.bind(control),
    };

    // Override setValue method
    control.setValue = function (value: any, options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`🎛️ FormControl [${path}] - setValue:`, value);
        return originalMethods.setValue(value, options);
    };

    // Override patchValue method
    control.patchValue = function (value: any, options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`🎛️ FormControl [${path}] - patchValue:`, value);
        return originalMethods.patchValue(value, options);
    };

    // Override reset method
    control.reset = function (value?: any, options?: { onlySelf?: boolean; emitEvent?: boolean }) {
        console.error(`🎛️ FormControl [${path}] - reset:`, value);
        return originalMethods.reset(value, options);
    };

    // Override registerOnChange method
    control.registerOnChange = function (fn: any) {
        console.error(`🎛️ FormControl [${path}] - registerOnChange`);
        return originalMethods.registerOnChange(fn);
    };

    // Override registerOnDisabledChange method
    control.registerOnDisabledChange = function (fn: any) {
        console.error(`🎛️ FormControl [${path}] - registerOnDisabledChange`);
        return originalMethods.registerOnDisabledChange(fn);
    };

    return control;
}
