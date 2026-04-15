import { Directive, ElementRef, HostListener } from '@angular/core';

/**
 * This directive is used to allow only numbers and one dot in an input field.
 * It's a polyfill for the input type number, which is not supported in all browsers.
 */
@Directive({
    selector: '[onlyNumbers]',
    standalone: true,
})
export class InvianOnlyNumbersDirective {
    constructor(private elementRef: ElementRef) {}

    @HostListener('input', ['$event'])
    onInput() {
        const input = this.elementRef.nativeElement as HTMLInputElement;
        const value = input.value;

        // Remover todos los puntos excepto el primero
        const parts = value.split('.');
        if (parts.length > 2) {
            input.value = parts[0] + '.' + parts.slice(1).join('');
        }

        // Modificamos el regex para permitir solo un punto y números
        const regex = /^[0-9]*(\.[0-9]*)?$/;

        if (!regex.test(input.value)) {
            input.value = input.value.replace(/[^0-9.]+/g, '');
        }
    }
}
