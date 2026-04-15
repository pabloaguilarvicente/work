/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgStyle } from '@angular/common';
import { Component, EventEmitter, Input, Output, booleanAttribute, forwardRef, numberAttribute } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatRippleModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';

declare type Nullable<T> = T | null | undefined;

/**
 * Custom change event.
 * @see {@link TriStateCheckbox.onChange}
 * @group Events
 */
interface TriStateCheckboxChangeEvent {
    /**
     * Browser event.
     */
    originalEvent: Event;
    /**
     * Value of the checkbox.
     */
    value: boolean | null;
}

const TRISTATECHECKBOX_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InvianTriStateCheckboxComponent),
    multi: true,
};

@Component({
    selector: 'invian-tri-state-checkbox',
    templateUrl: './tri-state-checkbox.component.html',
    imports: [NgClass, NgStyle, MatIconModule, MatRippleModule],
    providers: [TRISTATECHECKBOX_VALUE_ACCESSOR],
})
export class InvianTriStateCheckboxComponent implements ControlValueAccessor {
    /**
     * When present, it specifies that the element should be disabled.
     * @group Props
     */
    @Input({ transform: booleanAttribute }) disabled: boolean | undefined;

    /**
     * Name of the component.
     * @group Props
     */
    @Input() name: string | undefined;

    /**
     * Defines a string that labels the input for accessibility.
     * @group Props
     */
    @Input() ariaLabel: string | undefined;

    /**
     * Establishes relationships between the component and label(s) where its value should be one or more element IDs.
     * @group Props
     */
    @Input() ariaLabelledBy: string | undefined;

    /**
     * Index of the element in tabbing order.
     * @group Props
     */
    @Input({ transform: numberAttribute }) tabindex: number | undefined;

    /**
     * Identifier of the focus input to match a label defined for the component.
     * @group Props
     */
    @Input() inputId: string | undefined;

    /**
     * Inline style of the component.
     * @group Props
     */
    @Input() style: Record<string, any> | null | undefined;

    /**
     * Label of the checkbox.
     * @group Props
     */
    @Input() label: string | undefined;

    /**
     * When present, it specifies that the component cannot be edited.
     * @group Props
     */
    @Input({ transform: booleanAttribute }) readonly: boolean | undefined;

    /**
     * Callback to invoke on value change.
     * @param {TriStateCheckboxChangeEvent} event - Custom change event.
     * @group Emits
     */
    @Output() stateChange: EventEmitter<TriStateCheckboxChangeEvent> = new EventEmitter<TriStateCheckboxChangeEvent>();

    private focused: Nullable<boolean>;

    public value: Nullable<boolean>;

    onClick(event: Event, input: HTMLInputElement) {
        if (!this.disabled && !this.readonly) {
            this.toggle(event);
            this.focused = true;
            input.focus();
        }
    }

    toggle(event: Event) {
        if (this.value === null || this.value === undefined) this.value = true;
        else if (this.value === true) this.value = false;
        else if (this.value === false) this.value = null;

        this.onModelChange(this.value);
        this.stateChange.emit({
            originalEvent: event,
            value: this.value,
        });
    }

    onFocus() {
        this.focused = true;
    }

    onBlur() {
        this.focused = false;
        this.onModelTouched();
    }

    onModelChange: any = () => {};

    onModelTouched: any = () => {};

    registerOnChange(fn: any): void {
        this.onModelChange = fn;
    }

    registerOnTouched(fn: any): void {
        this.onModelTouched = fn;
    }

    writeValue(value: any): void {
        this.value = value;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled = isDisabled;
    }
}
