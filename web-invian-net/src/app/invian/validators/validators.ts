/* eslint-disable no-useless-escape */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isAfter, isBefore } from 'date-fns';
import { set } from 'lodash-es';

export class InvianValidators {
    /**
     * Has lowercase
     *
     * @param value type string
     * @returns type boolean
     */
    static hasLowerCase(value: string): boolean {
        return new RegExp(/[a-z]/).test(value);
    }

    /**
     * Has uppercase
     *
     * @param value type string
     * @returns type boolean
     */
    static hasUpperCase(value: string): boolean {
        return new RegExp(/[A-Z]/).test(value);
    }

    static isDecimal(maxDecimals: number): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            const value = control.value;
            if (value === null || value === undefined || value === '') {
                return null;
            }
            const floatRegex = new RegExp(`^-?\\d+(\\.\\d{0,${maxDecimals}})?$`);

            const valid = floatRegex.test(value);
            return valid ? null : { invalidDecimal: true };
        };
    }

    static googleMapsPointValidator(): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            const value = control.value;

            // Check for empty or non-string input
            if (!value || typeof value !== 'string') {
                return { invalidGoogleLocation: 'lat_long.invalid_format' };
            }

            const parts = value.split(',').map((part) => part.trim());
            if (parts.length !== 2) {
                return { invalidGoogleLocation: 'lat_long.invalid_format' };
            }

            const [lat, lng] = parts.map((coord) => parseFloat(coord));

            // Check for NaN values
            if (isNaN(lat) || isNaN(lng)) {
                return { invalidGoogleLocation: 'lat_long.invalid' };
            }

            const isLatValid = lat >= -90 && lat <= 90;
            const isLngValid = lng >= -180 && lng <= 180;

            if (!isLatValid || !isLngValid) {
                return { invalidGoogleLocation: 'lat_long.incorrect_range' };
            }

            return null;
        };
    }

    /**
     * Has special characters
     *
     * @param value type string
     * @returns type boolean
     */
    static hasSpecialCharacter(value: string): boolean {
        return new RegExp(/[!@#\$%\^&\*]/).test(value);
    }

    /**
     * @description
     * Validator that requires the control have a value that follows an URL pattern
     *
     * @usageNotes
     *
     * ### Validate that the field is an URL
     *
     * ```typescript
     * const control = new FormControl('', InvianValidators.isURL);
     *
     *
     * ```
     *
     * @returns An error map with the `invalidUrl` property
     * if the validation check fails, otherwise `null`.
     *
     * @see `updateValueAndValidity()`
     *
     */
    static isURL(control: AbstractControl): ValidationErrors | null {
        if (!control.value) {
            return null;
        }

        const urlPattern = new RegExp(/^(https?):\/\/[^\s/$.?#].[^\s]*\.[^\s]{2,}$/i);

        if (!urlPattern.test(control.value)) {
            return {
                invalidUrl: true,
            };
        }
        return null;
    }

    /**
     * Validates that the array has a minimum length.
     *
     * @param minLength The minimum length required for the array.
     * @returns A validator function that returns an error if the array length is less than the specified minimum length, otherwise null.
     */
    static minArrayLength(minLength: number): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            if (!control.value) {
                return null;
            }

            if (control.value.length < minLength) {
                return {
                    minArrayLength: {
                        requiredLength: minLength,
                        actualLength: control.value.length,
                    },
                };
            }
            return null;
        };
    }

    /**
     * Validates that the array has a maximum length.
     *
     * @param maxLength The maximum length required for the array.
     * @returns A validator function that returns an error if the array length is greater than the specified maximum length, otherwise null.
     */

    static maxArrayLength(maxLength: number): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            if (!control.value) {
                return null;
            }

            if (control.value.length > maxLength) {
                return {
                    maxArrayLength: {
                        requiredLength: maxLength,
                        actualLength: control.value.length,
                    },
                };
            }
            return null;
        };
    }

    /**
     * @description
     * Validator that requires the control have a value that follows an phone number pattern
     *
     * @usageNotes
     *
     * ### Validate that the field is an phone number
     *
     * ```typescript
     * const control = new FormControl('', InvianValidators.isPhonenumber);
     *
     *
     * ```
     *
     * @returns An error map with the `invalidPhonenumber` property
     * if the validation check fails, otherwise `null`.
     *
     * @see `updateValueAndValidity()`
     *
     */
    static isPhonenumber(control: AbstractControl): ValidationErrors | null {
        if (!control.value) {
            return null;
        }

        const urlPattern = new RegExp(/^\+?\d[\d\s]*$/i);

        if (!urlPattern.test(control.value)) {
            return {
                invalidPhonenumber: true,
            };
        }
        return null;
    }

    /**
     * Has numbers
     *
     * @param value type string
     * @returns type boolean
     */
    static hasNumber(value: string): boolean {
        return new RegExp(/[0-9]/).test(value);
    }

    /**
     * Check for empty (optional fields) values
     *
     * @param value
     */
    static isEmptyInputValue(value: any): boolean {
        return value === null || value.length === 0;
    }

    /**
     * Validates that the password meets the specifications
     *
     * @param formControl
     * @returns
     */
    static password: ValidatorFn = (formControl: AbstractControl): ValidationErrors | null => {
        // Return if control doesn't exist
        if (!formControl) {
            return null;
        }

        // Get the value of the control
        const value = formControl.value;

        // Don't validate empty values on the control
        if (this.isEmptyInputValue(value)) {
            return null;
        }

        let errors = {};

        if (!this.hasUpperCase(value)) {
            errors = set(errors, 'atLeast1UppercaseLetter', true);
            return errors;
        }

        if (!this.hasLowerCase(value)) {
            errors = set(errors, 'atLeast1LowercaseLetter', true);
            return errors;
        }

        if (!this.hasSpecialCharacter(value)) {
            errors = set(errors, 'atLeast1SpecialCharacter', true);
            return errors;
        }

        if (!this.hasNumber(value)) {
            errors = set(errors, 'atLeast1Number', true);
            return errors;
        }

        if (value.length < 8) {
            errors = set(errors, 'atLeast8Characters', true);
            return errors;
        }

        return null;
    };

    /**
     *
     * @param minControlName : string - The name of the control that contains the minimum value
     * @param maxControlName : string - The name of the control that contains the maximum value
     * @param inclusive : boolean - Whether the range is inclusive or not. If its true, the minimum value must be
     * less than or equal to the maximum value. If its false, the minimum value must be less than the maximum value.
     * @returns
     */
    static numberRangeValidator(minControlName: string, maxControlName: string, inclusive = false): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            const min = control.get(minControlName)?.value;
            const max = control.get(maxControlName)?.value;

            const isInvalid = inclusive ? min > max : min >= max;

            if (min !== null && max !== null && isInvalid) {
                return { invalidNumberRange: true };
            }
            return null;
        };
    }

    /**
     * Must match validator
     *
     * @param controlPath A dot-delimited string values that define the path to the control.
     * @param matchingControlPath A dot-delimited string values that define the path to the matching control.
     */
    static mustMatch(controlPath: string, matchingControlPath: string): ValidatorFn {
        return (formGroup: AbstractControl): ValidationErrors | null => {
            // Get the control and matching control
            const control = formGroup.get(controlPath);
            const matchingControl = formGroup.get(matchingControlPath);

            // Return if control or matching control doesn't exist
            if (!control || !matchingControl) {
                return null;
            }

            // Delete the mustMatch error to reset the error on the matching control
            if (matchingControl.hasError('mustMatch')) {
                delete matchingControl.errors?.['mustMatch'];
                matchingControl.updateValueAndValidity();
            }

            // Don't validate empty values on the matching control
            // Don't validate if values are matching
            if (this.isEmptyInputValue(matchingControl.value) || control.value === matchingControl.value) {
                return null;
            }

            // Prepare the validation errors
            const errors = { mustMatch: true };

            // Set the validation error on the matching control
            matchingControl.setErrors(errors);

            // Return the errors
            return errors;
        };
    }

    /**
     * Validates if the value is of the numeric type
     *
     * @param formControl
     * @returns
     */
    static isNumeric: ValidatorFn = (formControl: AbstractControl): ValidationErrors | null => {
        // Return if control doesn't exist or the value is null
        if (!formControl || formControl.value === null) {
            return null;
        }

        // Delete the error to reset the error in the control
        if (formControl.hasError('isNumeric')) {
            delete formControl.errors?.['isNumeric'];
            formControl.updateValueAndValidity();
        }

        // Do not validate if the values are numeric
        if (typeof formControl.value === 'number') {
            return null;
        }

        // Prepare the validation errors
        const errors = { isNumeric: true };

        // Set the validation error on the control
        formControl.setErrors(errors);

        // Return the errors
        return errors;
    };

    /**
     * Validates if the value is integer
     *
     * @param formControl
     * @returns
     */
    static isInteger: ValidatorFn = (formControl: AbstractControl): ValidationErrors | null => {
        // Return if control doesn't exist or the value is null
        if (!formControl || formControl.value === null) {
            return null;
        }

        // Delete the error to reset the error in the control
        if (formControl.hasError('isInteger')) {
            delete formControl.errors?.['isInteger'];
            formControl.updateValueAndValidity();
        }

        // Do not check if the values are integers
        if (new RegExp('^[-+]?[0-9]+$').test(formControl.value)) {
            return null;
        }

        // Prepare the validation errors
        const errors = { isInteger: true };

        // Set the validation error on the control
        formControl.setErrors(errors);

        // Return the errors
        return errors;
    };

    /**
     * Validates the maximum of integers
     *
     * @param value
     * @returns
     */
    static maxInteger(value: number): ValidatorFn {
        return (formControl: AbstractControl): ValidationErrors | null => {
            // Return if control doesn't exist or the value is null
            if (!formControl || formControl.value === null) {
                return null;
            }

            // Delete the error to reset the error in the control
            if (formControl.hasError('maxInteger')) {
                delete formControl.errors?.['maxInteger'];
                formControl.updateValueAndValidity();
            }

            // Do not validate if the values do not exceed the integer amount
            if (new RegExp('^[-+]?[0-9]{0,' + value + '}(\\.[0-9]+)?$').test(formControl.value)) {
                return null;
            }

            // Prepare the validation errors
            const intValue = Number(formControl.value);

            // if (isNaN(intValue) || !Number.isInteger(intValue)) {
            //     return null;
            // }
            //
            // if (intValue <= value) {
            //     return null;
            // }

            // const errors = { maxInteger: true };
            const errors = { maxInteger: { requiredLength: value, actual: intValue } };
            // Set the validation error on the control
            formControl.setErrors(errors);

            // Return the errors
            return errors;
        };
    }

    /**
     * Validates the maximum of decimals
     *
     * @param value
     * @returns
     */
    static maxDecimal(value: number): ValidatorFn {
        return (formControl: AbstractControl): ValidationErrors | null => {
            // Return if control doesn't exist or the value is null
            if (!formControl || formControl.value === null) {
                return null;
            }

            // Delete the error to reset the error in the control
            if (formControl.hasError('maxDecimal')) {
                delete formControl.errors?.['maxDecimal'];
                formControl.updateValueAndValidity();
            }

            // Do not validate if the values do not exceed the decimal amount
            if (new RegExp('^[-+]?[0-9]+(\\.[0-9]{0,' + value + '})?$').test(formControl.value)) {
                return null;
            }

            // Prepare the validation errors
            // const errors = { maxDecimal: true };
            const errors = { maxDecimal: { requiredLength: value, actual: formControl.value } };

            // Set the validation error on the control
            formControl.setErrors(errors);

            // Return the errors
            return errors;
        };
    }

    /**
     * Validator to check if a date is less than a given date.
     * @param maxDate The minimum date allowed.
     * @returns A ValidatorFn that returns an error object if the validation fails.
     */
    static minDate(minDate: Date): ValidatorFn {
        return (control: AbstractControl) => {
            const controlDate = new Date(control.value);

            if (!control.value || isNaN(controlDate.getTime())) {
                return null; // Valid if no value or invalid date format.
            }

            return isBefore(controlDate, minDate)
                ? { minDate: true, minDateValue: minDate, currentDate: controlDate }
                : null;
        };
    }

    /**
     * Validator to check if a date is higher than a given date.
     * @param maxDate : Date - The maximum date allowed
     * @returns A ValidatorFn that returns an error object if the validation fails.
     */
    static maxDate(maxDate: Date): ValidatorFn {
        return (control: AbstractControl) => {
            const controlDate = new Date(control.value);

            if (!control.value || isNaN(controlDate.getTime())) {
                return null; // Valid if no value or invalid date format.
            }

            return isAfter(controlDate, maxDate)
                ? { maxDate: true, maxDateValue: maxDate, currentDate: controlDate }
                : null;
        };
    }

    /**
     * Validates the minimum time
     *
     * @param value Format: 'HH:mm'
     * @returns
     */
    static minTime(value: string): ValidatorFn {
        return (formControl: AbstractControl): ValidationErrors | null => {
            // Return if control doesn't exist
            if (!formControl) {
                return null;
            }

            // Delete the error to reset the error in the control
            if (formControl.hasError('minTime')) {
                delete formControl.errors?.['minTime'];
                formControl.updateValueAndValidity();
            }

            const enteredTime = new Date(`2000-01-01T${formControl.value}`);
            const minDateTime = new Date(`2000-01-01T${value}`);

            // Do not validate if the values do not exceed the minimum time
            if (enteredTime >= minDateTime) {
                return null;
            }

            // Prepare the validation errors
            const errors = { minTime: true };

            // Set the validation error on the control
            formControl.setErrors(errors);

            // Return the errors
            return errors;
        };
    }

    static isAspectRatio: ValidatorFn = (formControl: AbstractControl): ValidationErrors | null => {
        // Return if control doesn't exist
        if (!formControl) {
            return null;
        }

        // Delete the error to reset the error in the control
        if (formControl.hasError('invalidAspectRatio')) {
            delete formControl.errors?.['invalidAspectRatio'];
            formControl.updateValueAndValidity();
        }

        // Get the value of the control
        const value = formControl.value;

        // Don't validate empty values on the control
        if (this.isEmptyInputValue(value)) {
            return null;
        }

        // Check if the value is a valid aspect ratio
        const aspectRatioPattern = new RegExp(/^\d+(\.\d+)?:\d+(\.\d+)?$/);

        if (!aspectRatioPattern.test(value)) {
            return { invalidAspectRatio: true };
        }

        // Split the aspect ratio
        const [width, height] = value.split(':').map(Number);

        // Check if the aspect ratio is valid
        if (width <= 0 || height <= 0) {
            return { invalidAspectRatio: true };
        }

        // Return null if the aspect ratio is valid
        return null;
    };

    /**
     * Verify if the value is greater than the specified value (exclusive)
     * @param minValue : number - The value that must be exceeded
     * @returns
     */
    static greaterThan(minValue: number): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            const value = control.value;
            if (value === null || value === undefined || value === '') {
                return null;
            }
            const valid = value > minValue;
            return valid ? null : { greaterThan: { greaterThan: minValue } };
        };
    }

    /**
     * Verify if the value is less than the specified value (exclusive)
     * @param maxValue : number - The value that must not be reached
     * @returns
     */
    static lessThan(maxValue: number): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            const value = control.value;
            if (value === null || value === undefined || value === '') {
                return null;
            }
            const valid = value < maxValue;
            return valid ? null : { lessThan: { lessThan: maxValue } };
        };
    }

    static emailRegex = new RegExp('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');
}
