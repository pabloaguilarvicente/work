/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    forwardRef,
    Input,
    OnChanges,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { cloneDeep } from 'lodash-es';

export type NativePrimitive = string | number | boolean | symbol | bigint | null | undefined;

/**
 * name: string - It is an unique key for the group
 * options: SelectorGroupedOption[] - list of options
 * {
 *    label: string - Name printed on the selector
 *    value: any - Determine which value wil have the label. It has to be an primitive type
 * }
 */
export interface SelectorGrouped {
    disabled?: boolean;
    name: string;
    options: SelectorGroupedOption[];
}

interface SelectorGroupedOption {
    label: string;
    value: NativePrimitive;
}

@Component({
    selector: 'invian-multiple-grouped-selector',
    templateUrl: './multiple-grouped-selector.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => InvianMultipleGroupedSelectorComponent),
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: forwardRef(() => InvianMultipleGroupedSelectorComponent),
            multi: true,
        },
    ],
    standalone: true,
    imports: [
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatChipsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatCheckboxModule,
    ],
})
export class InvianMultipleGroupedSelectorComponent implements OnChanges, AfterViewInit, ControlValueAccessor {
    private control!: AbstractControl | null;

    protected isRequired = false;
    protected maximumChips = 2;

    @Input() groupedOptions: SelectorGrouped[] = [];
    @Input() label = '';
    @Input() placeholder = '';
    @Output() selectionChange = new EventEmitter<any[]>();
    @ViewChild('chipContainer', { static: false }) chipContainer!: ElementRef;
    @ViewChild(MatMenuTrigger) menuTrigger!: MatMenuTrigger;

    dropdownOpen = false;
    isDisabled = false;
    onChange = (value: any) => {
        //No empty
    };
    onTouched = () => {
        //No empty
    };
    selectedChips: string[] = [];
    value: any[] = [];

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['groupedOptions'].currentValue) {
            const values = new Set<NativePrimitive>();
            changes['groupedOptions'].currentValue.forEach((group: SelectorGrouped) => {
                group.options.map((option: SelectorGroupedOption) => {
                    if (values.has(option.value)) {
                        console.error(
                            'InvianMultipleGroupedSelectorComponent - Every value should be unique. Having equal values may results in a unexpected behaviour in the component'
                        );
                    }
                    values.add(option.value);
                });
            });
        }
    }

    ngAfterViewInit(): void {
        this.calculateVisibleChips();
        window.addEventListener('resize', () => this.calculateVisibleChips());
    }

    calculateVisibleChips(): void {
        const containerWidth = this.chipContainer.nativeElement.offsetWidth;
        const chipWidth = 100;
        this.maximumChips = Math.floor(containerWidth / (chipWidth + 8));
    }

    getSelectedLabels(): string {
        const selectedLabels: string[] = [];

        this.groupedOptions.forEach((group) => {
            group.options.forEach((option) => {
                if (this.value.includes(option.value)) {
                    selectedLabels.push(option.label);
                }
            });
        });

        return selectedLabels.join(', ');
    }

    isGroupSelected(group: SelectorGrouped): boolean {
        return group.options.every((option) => this.value.includes(option.value));
    }

    public isOptionSelected(optionValue: any): boolean {
        return this.value.includes(optionValue);
    }

    public notifyValueChange(): void {
        this.onChange(this.value);
        this.onTouched();
        this.selectionChange.emit(this.value);
    }

    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    // Validator method
    registerOnValidatorChange?(fn: () => void): void {
        // No empty
    }

    setDisabledState(isDisabled: boolean): void {
        this.isDisabled = isDisabled;
    }

    public toggleDropdown() {
        this.dropdownOpen = !this.dropdownOpen;
    }

    public toggleGroupSelection(group: SelectorGrouped): void {
        const groupValues = group.options.map((option) => option.value);
        const hasAllSelected = groupValues.every((value) => this.value.includes(value));

        if (hasAllSelected) {
            this.value = this.value.filter((value) => !groupValues.includes(value));
        } else {
            this.value = [...this.value, ...groupValues.filter((value) => !this.value.includes(value))];
        }

        this.notifyValueChange();
    }

    public toggleOption(option: SelectorGroupedOption): void {
        if (this.value.includes(option.value)) {
            this.value = this.value.filter((value) => value !== option.value);
        } else {
            this.value = [...this.value, option.value];
        }

        this.notifyValueChange();
    }

    validate(control: AbstractControl): ValidationErrors | null {
        this.control = control; // Save the control reference
        this.checkIfRequired();
        return null; // This component does not provide extra validation
    }

    public writeValue(value: any[]): void {
        this.value = value || [];
        this.value = cloneDeep(this.value);
        setTimeout(() => {
            const selectedChips: string[] = [];
            this.groupedOptions.forEach((grouped) => {
                grouped.options.forEach((option) => {
                    if (this.value.includes(option.value)) {
                        selectedChips.push(option.label);
                    }
                });
            });

            this.selectedChips = selectedChips;
        });
    }

    private checkIfRequired(): void {
        if (!this.control) return;

        this.isRequired = this.control.hasValidator && this.control.hasValidator(Validators.required);
    }
}
