import { FormControl, FormGroup } from '@angular/forms';

/**
 * Trim all form values
 * @param formGroup type of FormGroup
 * @returns type of FormGroup
 */
export function trimForm<T extends FormGroup>(formGroup: T): T {
    Object.keys(formGroup.controls).forEach((key) => {
        if (formGroup.controls[key] instanceof FormGroup) {
            formGroup.setControl(key, trimForm(formGroup.controls[key] as FormGroup));
        } else {
            const abstractControl: FormControl = formGroup.controls[key] as FormControl;
            if (typeof abstractControl.value === 'string') {
                abstractControl.setValue(abstractControl.value.trim().replace(/\s+/g, ' '));
            }
        }
    });

    return formGroup;
}
