import { Directive, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import { isDecimalSeparator, validateNumericString } from '@shared/functions/validate-numeric-string';
import { get } from 'lodash-es';

export interface InputNumber {
    maxInt?: number;
    maxDec?: number;
}

@Directive({
    selector: '[invianInputNumber]',
    standalone: true,
})
export class InvianInputNumberDirective implements OnInit {
    @Input() invianInputNumber?: InputNumber;
    @Input() showArrows = false;

    private maxIntegerLength!: number;
    private maxDecimalLength!: number;
    private acceptedKeys: string[] = ['Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    private isDecimal = false;

    /**
     * Constructor
     */
    constructor(private elementRef: ElementRef) {}

    ngOnInit(): void {
        // If you have limits
        // Sets default data for maxIntegerLength and maxDecimalLength
        if (this.invianInputNumber) {
            this.maxIntegerLength = this.invianInputNumber.maxInt ? this.invianInputNumber.maxInt : 4;
            this.maxDecimalLength = this.invianInputNumber.maxDec ? this.invianInputNumber.maxDec : 2;
        }

        // add or not the class that allows to hide the input arrows
        this.elementRef.nativeElement.classList.toggle('hide-arrows-input', !this.showArrows);
    }

    /**
     *  Handle the characters that can be accepted in the input
     * @param event
     */
    @HostListener('keydown', ['$event'])
    onKeyDown(event: KeyboardEvent) {
        // validates if they are accepted characters
        if (
            !this.acceptedKeys.includes(event.key) &&
            !validateNumericString(event.key) &&
            isDecimalSeparator(event.key) &&
            this.isDecimal
        ) {
            event.preventDefault();
        }

        if (isDecimalSeparator(event.key) || this.acceptedKeys.includes(event.key)) {
            return;
        }

        // If you have limits
        if (this.invianInputNumber) {
            const currentValue = this.elementRef.nativeElement.value;

            const values = currentValue.split('.');

            // validates if it does not exceed the maximum size
            if (
                currentValue.length ===
                this.maxIntegerLength + (values[1] ? this.maxDecimalLength : 0) + (this.isDecimal ? 1 : 0)
            ) {
                event.preventDefault();
            }
        }
    }

    /**
     * Sets the maximum number of integer and decimal digits
     * @param event
     */
    @HostListener('input', ['$event'])
    onInput(event: InputEvent) {
        if (isDecimalSeparator(event.data) || this.elementRef.nativeElement.value.includes('.')) {
            this.isDecimal = true;
        } else {
            this.isDecimal = false;
        }

        if (isDecimalSeparator(event.data) || this.acceptedKeys.includes(event.data || '')) return;

        // If you have limits
        if (this.invianInputNumber) {
            const currentValue = this.elementRef.nativeElement.value;

            const separator = currentValue.includes('.') ? '.' : '';
            const values = currentValue.split('.');

            const integerPart = get(values, '[0]', '0').slice(0, this.maxIntegerLength);
            const decimalPart = get(values, '[1]')?.slice(0, this.maxDecimalLength);

            const inputValue = integerPart + separator + (decimalPart ? decimalPart : '');

            this.elementRef.nativeElement.value = inputValue;

            if (currentValue !== this.elementRef.nativeElement.value) {
                event.stopPropagation();
            }
        }
    }
}
