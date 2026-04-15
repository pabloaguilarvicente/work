/* eslint-disable @typescript-eslint/no-explicit-any */
import { inject, Pipe, PipeTransform } from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';

@Pipe({
    name: 'validationError',
    standalone: true,
})
export class InvianValidationErrorPipe implements PipeTransform {
    private translate = inject(TranslateService);

    /**
     * Transforms validation errors into user-friendly messages.
     * @param errors
     * @returns
     */
    transform(errors: ValidationErrors | null): string {
        if (!errors) {
            return '';
        }

        const messages: string[] = [];

        const errorMessagesMap: Record<string, (error: any) => string> = {
            required: () => this.translate.instant('required_field'),
            minlength: (error) => this.translate.instant('min_length.characters', { value: error.requiredLength }),
            maxlength: (error) => this.translate.instant('max_length.characters', { value: error.requiredLength }),
            pattern: (error) => this.translate.instant('invalid_format', { value: error.requiredPattern }),
            invalidAspectRatio: () => this.translate.instant('aspect_ratio.invalid'),
            min: (error) => this.translate.instant('min_value.value', { value: error.min }),
            max: (error) => this.translate.instant('max_value.value', { value: error.max }),
            greaterThan: (error) => this.translate.instant('greater_than.value', { value: error.greaterThan }),
            lessThan: (error) => this.translate.instant('less_than.value', { value: error.lessThan }),
            isInteger: () => this.translate.instant('only_integer'),
            isNumeric: () => this.translate.instant('only_number'),
            maxInteger: (error) => this.translate.instant('max_length.digits', { value: error.requiredLength }),
            maxDecimal: (error) => this.translate.instant('max_length.decimal_digits', { value: error.requiredLength }),
            email: () => this.translate.instant('email.invalid'),
        };

        for (const key of Object.keys(errors)) {
            const errorHandler = errorMessagesMap[key];
            if (errorHandler) {
                messages.push(errorHandler(errors[key]));
            } else {
                messages.push(this.translate.instant('invalid_field.label'));
            }
        }

        return messages.join(' ');
    }
}
