/* eslint-disable @typescript-eslint/no-explicit-any */
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewChecked,
    Component,
    Inject,
    Provider,
    ViewEncapsulation,
    forwardRef,
    input,
    output,
} from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FieldConfig, Property } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { aspectRatiosData } from '@modules/admin/settings/inventory/measures/measures.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { filter, find, get, includes, isArray, isFunction, isNil, isString } from 'lodash-es';

const SELECTOR_VALUE_ACCESSOR: Provider = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => ArtSelectorComponent),
    multi: true,
};

@Component({
    selector: 'art-selector',
    templateUrl: './art-selector.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [
        NgTemplateOutlet,
        MatSelectModule,
        MatTooltipModule,
        MatIconModule,
        MatButtonModule,
        MatChipsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianMediaFilesComponent,
    ],
    providers: [SELECTOR_VALUE_ACCESSOR],
})
export class ArtSelectorComponent implements ControlValueAccessor, AfterViewChecked {
    public formControl = new FormControl();

    // Inputs
    public label = input<string>('');
    public placeholder = input<string>('');
    public subscriptSizing = input<'fixed' | 'dynamic'>('fixed');
    public cleanable = input<boolean>(false);
    public multiple = input<boolean>(false);
    public fieldConfig = input.required<FieldConfig>();
    public dataSource = input<any[]>([]);

    // Outputs
    public selectionChange = output<any>();

    /**
     * Constructor
     */
    constructor(
        @Inject(DOCUMENT) private document: Document,
        public translateService: TranslateService
    ) {}

    ngAfterViewChecked(): void {
        this.dataSource().forEach((item) => {
            if (item.art) item.art.aspect_ratio = this.getAspectRation(item.id);
            if (item.art_temporary) item.art_temporary.aspect_ratio = this.getAspectRation(item.id);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ ControlValueAccessor Methods
    // -----------------------------------------------------------------------------------------------------

    writeValue(value: any): void {
        this.formControl.setValue(value);
    }

    registerOnChange(fn: any): void {
        this.formControl.valueChanges.subscribe(fn);
    }

    registerOnTouched(): void {
        this.formControl.markAsTouched();
    }

    setDisabledState(isDisabled: boolean): void {
        if (isDisabled) {
            this.formControl.disable();
        } else {
            this.formControl.enable();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getAspectRation(value: any): string {
        // Get the element of DOM by id
        const element: HTMLElement | null = this.document.getElementById('mediaFile_' + value.toString());

        // If the element does not exist, it returns the default aspect ratio.
        if (!element) return '1:1';

        // Get the width and height of the element
        const width = element.clientWidth;
        const height = element.clientHeight;

        if (width <= 0 || height <= 0) return '1:1';

        // Get the greatest common divisor
        const gcd = (a: number, b: number): number => {
            return b === 0 ? a : gcd(b, a % b);
        };

        // Get the aspect ratio width and height
        const ratio = gcd(width, height);

        // Calculate the aspect ratio width and height
        const aspectRatioWidth = width / ratio;
        const aspectRatioHeight = height / ratio;

        // Get the common ratios
        const commonRatios = aspectRatiosData;

        // Get the closest ratio
        const closestRatio = commonRatios.reduce(
            (accumulator, currentValue) => {
                const [w, h] = currentValue.split(':').map(Number);
                const diff = Math.abs(w / h - aspectRatioWidth / aspectRatioHeight);

                // If the difference is less than the previous one, it returns the new ratio.
                return diff < accumulator.diff ? { ratio: currentValue, diff } : accumulator;
            },
            { ratio: '1:1', diff: Infinity } // Default ratio
        );

        return closestRatio.ratio;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get values inside an array or object
     *
     * @param data
     * @param value
     * @returns
     */
    public getValue(data: any, value: string): any {
        if (!data) return null;

        return get(data, value);
    }

    /**
     * Get item inside an array
     *
     * @param data
     * @param options
     * @param value
     * @returns
     */
    public getItem(data: any, options: any, value: string): any {
        if (isNil(data)) return null;

        return options.find((item: any) => get(item, value) === data);
    }

    /**
     * Get text inside an array
     *
     * @param data
     * @param labels type string | Property[] | function
     * @returns
     */
    public getText(
        data: any,
        translateService: TranslateService,
        labels?: string | Property[] | ((row: any) => string)
    ): string {
        if (!data || !labels) return '';

        // If it is a string, it returns the value of the object.
        if (isString(labels)) {
            const value = get(data, labels);
            const translate = isString(value) ? translateService.instant(value) : value;
            return isString(translate) ? translate : value;
        }

        // If it is a function, it returns the result of the function.
        if (isFunction(labels)) return labels(data) ?? '';

        // If it is an array, it returns the concatenated values of the object.
        if (isArray(labels)) {
            const response: string[] = [];

            labels.forEach((label) => {
                response.push(
                    [
                        label.before ? label.before : '',
                        label.value ? get(data, label.value) : '',
                        label.after ? label.after : '',
                    ].join('')
                );
            });

            return response.join(' ') ?? '';
        }

        return '';
    }

    public getFunctionValue(config: any, key: string, item: any, defaultValue: any): any {
        if (!config || !key) return defaultValue;

        const value = get(config, key);

        // If it is a function, it returns the result of the function.
        if (isFunction(value)) {
            return value(item);
        }

        // If it is not a function, it returns the default value.
        return defaultValue;
    }

    /**
     * Emits the change in the selection
     */
    public onSelectionChange(): void {
        const value = this.formControl.value;

        if (this.multiple()) {
            // If it is multiple, it returns the array of objects that match.
            const selection = filter(this.dataSource(), (data: any) =>
                includes(value, get(data, this.fieldConfig().value))
            );

            this.selectionChange.emit(selection);
            return;
        }

        // If it is not multiple, it returns the objects that match.
        const selection = find(this.dataSource(), [this.fieldConfig().value, value]);

        // TODO: Aspect ratio is added until it is part of the art service
        // if (value && selection) {
        //     selection.art.aspect_ratio = this.getAspectRation(value);
        // }

        // If it is not multiple, it returns the objects that match.
        this.selectionChange.emit(selection);
    }

    /**
     * Check if the field is clearable
     */
    public isClearable(cleanable: boolean, loading: boolean, multiple: boolean, value: any): boolean {
        return cleanable && !loading && (multiple ? value?.length > 0 : !isNil(value));
    }

    /**
     * Cast values when deleting one or all selections
     *
     * @param data
     */
    public onClearSelection(data?: any): void {
        if (data) {
            this.formControl.setValue(this.formControl.value.filter((item: any) => item !== data));
        } else {
            this.formControl.setValue(this.multiple() ? [] : null);
        }

        this.formControl.markAsTouched();
        this.formControl.markAsDirty();

        this.onSelectionChange();
    }
}
