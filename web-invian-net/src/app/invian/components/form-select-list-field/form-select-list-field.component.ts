/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    EventEmitter,
    Input,
    input,
    NgZone,
    OnChanges,
    OnDestroy,
    Output,
    SimpleChanges,
    ViewChild,
    ViewEncapsulation,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule, MatListOption } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FieldConfig, Property, StatusColor } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { GeneralService } from '@shared/services/general.service';
import {
    cloneDeep,
    filter as filterLodash,
    find,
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
    debounceTime,
    distinctUntilChanged,
    filter,
    forkJoin,
    map,
    Observable,
    pairwise,
    Subject,
    takeUntil,
    throttleTime,
} from 'rxjs';

@Component({
    selector: 'invian-form-select-list-field',
    templateUrl: './form-select-list-field.component.html',
    styleUrls: ['./form-select-list-field.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [
        NgClass,
        NgTemplateOutlet,
        ScrollingModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatListModule,
        FormsModule,
        ReactiveFormsModule,
        MatInputModule,
        MatFormFieldModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianMediaFilesComponent,
    ],
})
export class InvianFormSelectListFieldComponent implements AfterViewInit, OnChanges, OnDestroy {
    @ViewChild('virtualScrollOptions', { static: false }) virtualScrollOptions!: CdkVirtualScrollViewport;

    public filterControl: FormControl = new FormControl('');
    public filteredDataSource: any[] = [];
    public formControl = new FormControl();
    private params = {
        offset: 1,
        limit: 20,
    };
    private resultsLength!: number;
    private onDestroy = new Subject<void>();

    @Input() selectControl: FormControl | any = new FormControl();
    readonly label = input<string>('');
    readonly cleanable = input<boolean>(false);
    readonly multiple = input<boolean>(false);
    readonly searchable = input<boolean>(false);
    @Input() loading = false;
    readonly togglePosition = input<'before' | 'after'>('before');
    @Input() fieldConfig!: FieldConfig;
    @Input() serviceParams?: ServiceParams | null;
    @Input() dataSource?: any[] | null = [];

    @Output() selectionChange = new EventEmitter<any>();

    /**
     * Constructor
     */
    constructor(
        private ngZone: NgZone,
        private changeDetectorRef: ChangeDetectorRef,
        private generalService: GeneralService,
        public translateService: TranslateService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('selectControl' in changes) {
            this.setFormControl();
            this.onSelectionChange();
        }

        if ('dataSource' in changes && this.dataSource) {
            this.filteredDataSource = cloneDeep(this.dataSource);
        }

        // If the serviceParams change, the data is reset and the service is called again.
        if ('serviceParams' in changes && this.serviceParams) {
            this.dataSource = [];
            this.filteredDataSource = [];
            this.params.offset = 1;
            this.onGetService();
        }
    }

    ngAfterViewInit(): void {
        this.initEvents();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initEvents(): void {
        this.selectControl.valueChanges.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (values: any) => {
                this.formControl.setValue(this.multiple() ? values : !isNil(values) ? [values] : []);

                this.onSelectionChange();
            },
        });

        if (this.searchable()) {
            this.filterControl.valueChanges
                .pipe(takeUntil(this.onDestroy), debounceTime(500), distinctUntilChanged())
                .subscribe({
                    next: () => {
                        if (!this.serviceParams) {
                            this.applyFilter();
                        } else {
                            this.params.offset = 1;
                            this.virtualScrollOptions.scrollToIndex(0);
                            this.onGetService();
                        }
                    },
                });
        }

        if (this.serviceParams) {
            this.virtualScrollOptions
                .elementScrolled()
                .pipe(
                    takeUntil(this.onDestroy),
                    map(() => this.virtualScrollOptions.measureScrollOffset('bottom')),
                    pairwise(),
                    filter(([previousScroll, currentScroll]) => currentScroll < previousScroll && currentScroll < 126),
                    throttleTime(200)
                )
                .subscribe(() => {
                    this.ngZone.run(() => {
                        if (!this.loading && this.filteredDataSource.length < this.resultsLength) {
                            this.params.offset += 1;
                            this.onGetService();
                        }
                    });
                });
        }
    }

    private onGetService(params?: any, replaceLength = true): void {
        this.getService(params).subscribe({
            next: (response) => {
                this.setService(response, replaceLength);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getService(params?: any): Observable<PaginatedResponse> {
        this.loading = true;
        return this.generalService.getService(this.serviceParams!.route, this.getParams(params));
    }

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            contains: {
                text: this.filterControl.value,
            },
            offset: this.params.offset,
            limit: this.params.limit,
        };

        return setParams(defaultParams, merge({}, this.serviceParams!.params, params));
    }

    private setService(response: PaginatedResponse, replaceLength = true): void {
        this.dataSource = unionBy(this.dataSource, response.data, this.fieldConfig.value);

        if (this.filterControl.value) {
            if (this.params.offset === 1) {
                this.filteredDataSource = response.data;
            } else {
                this.filteredDataSource = unionBy(
                    cloneDeep(this.filteredDataSource),
                    response.data,
                    this.fieldConfig.value
                );
            }
        } else {
            this.filteredDataSource = cloneDeep(this.dataSource);
        }

        if (replaceLength) {
            this.resultsLength = get(response, 'meta.total', this.dataSource.length);
        }

        this.setFormControl();
        this.changeDetectorRef.detectChanges();
        this.loading = false;
    }

    /**
     * Filter applied to a list
     */
    private applyFilter(): any {
        const dataSource = new MatTableDataSource();
        dataSource.data = cloneDeep(this.dataSource!);
        dataSource.filter = this.filterControl.value.trim().toLowerCase();
        this.filteredDataSource = dataSource.filteredData;
        this.setFormControl();
        this.changeDetectorRef.detectChanges();
    }

    private setFormControl(): void {
        setTimeout(() => {
            this.formControl.setValue(this.multiple() ? this.selectControl.value : [this.selectControl.value]);
        });
    }

    private onSelectionChange(): void {
        const value = this.selectControl.value;

        if (!isNil(value)) {
            const observables = this.valuesSearch();

            if (observables.length > 0) {
                forkJoin(observables).subscribe({
                    next: (values) => {
                        values.forEach((each) => {
                            this.setService(each, false);
                        });

                        this.emitValues();
                    },
                });
            } else {
                this.emitValues();
            }
        } else {
            this.selectionChange.emit(null);
        }
    }

    /**
     * Search for selected values
     */
    private valuesSearch(): Observable<PaginatedResponse>[] {
        const observables: Observable<PaginatedResponse>[] = [];

        if (this.serviceParams) {
            if (!this.multiple()) {
                if (!find(this.dataSource, [this.fieldConfig.value, this.selectControl.value])) {
                    const params = {
                        contains: {
                            fields: this.fieldConfig.value,
                            text: this.selectControl.value,
                        },
                    };

                    observables.push(this.getService(params));
                }
            } else {
                this.selectControl.value.forEach((each: any) => {
                    if (each && !find(this.dataSource, [this.fieldConfig.value, each])) {
                        const params = {
                            contains: {
                                fields: this.fieldConfig.value,
                                text: each,
                            },
                        };

                        observables.push(this.getService(params));
                    }
                });
            }
        }

        return observables;
    }

    private emitValues(): void {
        const value = this.selectControl.value;

        if (this.multiple()) {
            // If it is multiple, it returns the array of objects that match.
            this.selectionChange.emit(
                filterLodash(this.dataSource, (data: any) => {
                    return includes(value, get(data, this.fieldConfig.value));
                }) ?? []
            );
        } else {
            // If it is not multiple, it returns the objects that match.
            this.selectionChange.emit(find(this.dataSource, [this.fieldConfig.value, value]) ?? null);
        }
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
    public getValue(data: any, value: string | ((row: any) => any)): any {
        if (!data) return null;

        // If it is a function, it returns the result of the function.
        if (isFunction(value)) return value(data);

        // If it is a string, it returns the value of the object.
        return get(data, value);
    }

    /**
     * Get status inside an function
     *
     * @param data
     * @param status type function
     * @returns
     */
    public getStatus(data: any, status?: (row: any) => StatusColor | null): StatusColor | null {
        if (!data || !status) return null;

        return status(data);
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
        if (isFunction(labels)) return labels(data);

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

            return response.join(' ');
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

    public setSelectionChange(data?: MatListOption): void {
        let value = cloneDeep(this.selectControl.value);

        if (data) {
            if (data.selected) {
                if (this.multiple()) {
                    if (!value) value = [];
                    value.push(data.value);
                } else {
                    value = data.value;
                }
            } else {
                if (this.multiple()) {
                    value = filterLodash(value, (each: any) => each !== data.value);
                } else {
                    value = null;
                }
            }

            this.selectControl.setValue(value);
            this.selectControl.markAsTouched();
            this.selectControl.markAsDirty();
        }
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
    public onClearSelection(): void {
        this.selectControl.setValue(this.multiple() ? [] : null);

        this.selectControl.markAsTouched();
        this.selectControl.markAsDirty();

        this.onSelectionChange();
    }
}
