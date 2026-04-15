/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    Injector,
    NgZone,
    OnChanges,
    OnDestroy,
    Provider,
    SimpleChanges,
    forwardRef,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import {
    ControlValueAccessor,
    FormControl,
    FormsModule,
    NG_VALUE_ACCESSOR,
    NgControl,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FieldConfig, Property } from '@invian/components/form-select-field/form-select-field.models';
import { filterPredicate } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { GeneralService } from '@shared/services/general.service';
import {
    cloneDeep,
    filter as filterLodash,
    get,
    includes,
    isArray,
    isFunction,
    isNil,
    isString,
    merge,
    unionBy,
} from 'lodash-es';
import {
    Observable,
    Subject,
    debounceTime,
    distinctUntilChanged,
    filter,
    map,
    pairwise,
    takeUntil,
    throttleTime,
} from 'rxjs';

const SELECTOR_VALUE_ACCESSOR: Provider = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => InvianChipsAutocompleteComponent),
    multi: true,
};

@Component({
    selector: 'invian-chips-autocomplete',
    templateUrl: './chips-autocomplete.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatChipsModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ScrollingModule,
        ReactiveFormsModule,
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatAutocompleteModule,
        TranslateModule,
        InvianCallbackPipe,
    ],
    providers: [SELECTOR_VALUE_ACCESSOR],
})
export class InvianChipsAutocompleteComponent implements ControlValueAccessor, OnChanges, AfterViewInit, OnDestroy {
    // viewChild
    private virtualScrollOptions = viewChild.required<CdkVirtualScrollViewport>('virtualScrollOptions');
    private input = viewChild.required<ElementRef<HTMLInputElement>>('input');

    // private properties
    private params = {
        offset: 1,
        limit: 20,
    };
    private resultsLength = 0;
    private onDestroy = new Subject<void>();

    // public properties
    protected readonly selectControl = new FormControl<any[] | null>(null);
    protected readonly inputControl = new FormControl<string>('');
    protected readonly separatorKeysCodes: number[] = [ENTER, COMMA];
    protected currentDataSource: any[] = [];
    protected filteredDataSource: any[] = [];
    protected readonly isRequired = signal(false);
    protected readonly loading = signal(false);

    // Inputs
    public readonly label = input<string>('');
    public readonly placeholder = input<string>('');
    public readonly panelClass = input<string>('');
    public readonly subscriptSizing = input<'fixed' | 'dynamic'>('fixed');
    public readonly floatLabel = input<'always' | 'auto'>('always');
    public readonly cleanable = input<boolean>(false);
    public readonly fieldConfig = input.required<FieldConfig>();
    public readonly serviceParams = input<ServiceParams | null>();
    public readonly dataSource = input<any[] | null>();

    // Outputs
    public readonly selectionChange = output<any>();

    /**
     * Constructor
     */
    constructor(
        private injector: Injector,
        private ngZone: NgZone,
        private generalService: GeneralService,
        public translateService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('dataSource' in changes && this.fieldConfig()) {
            this.currentDataSource = unionBy(this.currentDataSource, this.dataSource(), this.fieldConfig().value);
        }
    }

    ngAfterViewInit(): void {
        this.syncValidators();
        this.initEvents();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ ControlValueAccessor Methods
    // -----------------------------------------------------------------------------------------------------

    writeValue(value: any): void {
        this.selectControl.setValue(value);
    }

    registerOnChange(fn: any): void {
        this.selectControl.valueChanges.subscribe(fn);
    }

    registerOnTouched(fn: any): void {}

    setDisabledState(isDisabled: boolean): void {
        if (isDisabled) {
            this.selectControl.disable();
            this.inputControl.disable();
        } else {
            this.selectControl.enable();
            this.inputControl.enable();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private syncValidators(): void {
        const ngControl = this.injector.get(NgControl, null, { optional: true, self: true });

        if (ngControl?.control) {
            this.selectControl.setValidators(ngControl.control.validator);
            this.selectControl.setAsyncValidators(ngControl.control.asyncValidator);
            this.selectControl.updateValueAndValidity();
            this.isRequired.set(ngControl.control.hasValidator(Validators.required));
        }
    }

    /**
     * Event Initialization
     */
    private initEvents(): void {
        this.inputControl.valueChanges
            .pipe(takeUntil(this.onDestroy), debounceTime(500), distinctUntilChanged())
            .subscribe({
                next: (value) => {
                    this.filteredDataSource = [];
                    this.resultsLength = 0;

                    if (isNil(value) || value.trim() === '') {
                        return;
                    }

                    if (!this.serviceParams()) {
                        this.applyFilter();
                    } else {
                        this.loading.set(true);
                        this.params.offset = 1;
                        this.virtualScrollOptions().scrollToIndex(0);
                        this.onGetService();
                    }
                },
            });

        if (this.serviceParams()) {
            this.virtualScrollOptions()
                .elementScrolled()
                .pipe(
                    takeUntil(this.onDestroy),
                    map(() => this.virtualScrollOptions().measureScrollOffset('bottom')),
                    pairwise(),
                    filter(([previousScroll, currentScroll]) => currentScroll < previousScroll && currentScroll < 126),
                    throttleTime(200)
                )
                .subscribe(() => {
                    this.ngZone.run(() => {
                        if (!this.loading() && this.filteredDataSource.length < this.resultsLength) {
                            this.params.offset += 1;
                            this.onGetService();
                        }
                    });
                });
        }
    }

    private getService(params?: any): Observable<PaginatedResponse> {
        this.loading.set(true);
        return this.generalService.getService(this.serviceParams()!.route, this.getParams(params));
    }

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            contains: {
                text: this.inputControl.value,
            },
            offset: this.params.offset,
            limit: this.params.limit,
        };

        return setParams(defaultParams, merge({}, this.serviceParams()!.params, params));
    }

    private setService(response: PaginatedResponse, replaceLength = true): void {
        this.currentDataSource = unionBy(this.currentDataSource, response.data, this.fieldConfig().value);

        if (this.inputControl.value) {
            if (this.params.offset === 1) {
                this.filteredDataSource = response.data;
            } else {
                this.filteredDataSource = unionBy(this.filteredDataSource, response.data, this.fieldConfig().value);
            }
        } else {
            this.filteredDataSource = cloneDeep(this.currentDataSource);
        }

        if (replaceLength) {
            this.resultsLength = get(response, 'meta.total', 0);
        }

        this.loading.set(false);
    }

    /**
     * Filter applied to a list
     */
    private applyFilter(): any {
        const dataSource = new MatTableDataSource();
        dataSource.data = cloneDeep(this.currentDataSource);

        if (this.fieldConfig().settings?.dataSourceSearchFields) {
            dataSource.filterPredicate = (data: any, filter: string) => {
                return filterPredicate(data, filter, 'include', this.fieldConfig().settings?.dataSourceSearchFields);
            };
        }

        dataSource.filter = (this.inputControl.value ?? '').trim().toLowerCase();
        this.filteredDataSource = dataSource.filteredData;
    }

    /**
     * Emits the change in the selection
     */
    private onSelectionChange(): void {
        const controlValue = this.selectControl.value || [];

        // If it is multiple, it returns the array of objects that match.
        this.selectionChange.emit(
            filterLodash(this.currentDataSource, (data: any) => {
                return includes(controlValue, get(data, this.fieldConfig().value));
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onGetService(params?: any, replaceLength = true): void {
        this.getService(params).subscribe({
            next: (response) => {
                this.setService(response, replaceLength);
            },
            error: () => {
                this.loading.set(false);
            },
        });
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

    /**
     * Get values inside an array or object
     *
     * @param data
     * @param value
     * @returns
     */
    public getValue(data: any, value: string | ((row: any) => any)): any {
        if (!data) return null;

        // If it is a function, it returns the result of the function.
        if (isFunction(value)) return value(data);

        // If it is a string, it returns the value of the object.
        return get(data, value);
    }

    public add(event: MatChipInputEvent): void {
        this.input().nativeElement.value = '';
        this.inputControl.setValue('');

        const value = (event.value || '').trim();

        if (!value) return;

        // Validate against the field's validation pattern if provided
        if (
            this.fieldConfig().settings?.validationPattern &&
            new RegExp(this.fieldConfig().settings?.validationPattern || '').test(value) === false
        ) {
            return;
        }

        const controlValue = this.selectControl.value || [];

        if (value && !controlValue.includes(value)) {
            controlValue.push(value);
            this.selectControl.setValue(controlValue);

            this.selectControl.markAsTouched();
            this.selectControl.markAsDirty();

            // Emit the selection change after adding an item
            this.onSelectionChange();
        }
    }

    public selected(event: MatAutocompleteSelectedEvent): void {
        this.input().nativeElement.value = '';
        this.inputControl.setValue('');
        event.option.deselect();

        const value = (event.option.value || '').trim();

        if (!value) return;

        // Validate against the field's validation pattern if provided
        if (
            this.fieldConfig().settings?.validationPattern &&
            new RegExp(this.fieldConfig().settings?.validationPattern || '').test(value) === false
        ) {
            return;
        }

        const controlValue = this.selectControl.value || [];

        if (value && !controlValue.includes(value)) {
            controlValue.push(value);
            this.selectControl.setValue(controlValue);

            this.selectControl.markAsTouched();
            this.selectControl.markAsDirty();

            // Emit the selection change after adding an item
            this.onSelectionChange();
        }
    }

    /**
     * Check if the field is clearable
     */
    public isClearable(cleanable: boolean, loading: boolean, value: any): boolean {
        return cleanable && !loading && value?.length > 0;
    }

    public remove(value?: any): void {
        if (value) {
            this.selectControl.setValue((this.selectControl.value ?? []).filter((item: any) => item !== value));
        } else {
            this.selectControl.setValue([]);
        }

        this.selectControl.markAsTouched();
        this.selectControl.markAsDirty();

        // Emit the selection change after removing an item
        this.onSelectionChange();
    }
}
