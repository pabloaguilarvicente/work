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
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FieldConfig, Property, StatusColor } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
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
    find,
    get,
    includes,
    isArray,
    isFunction,
    isNil,
    isNumber,
    isString,
    merge,
    unionBy,
} from 'lodash-es';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import {
    debounceTime,
    distinctUntilChanged,
    filter,
    map,
    Observable,
    pairwise,
    Subject,
    Subscription,
    takeUntil,
    throttleTime,
} from 'rxjs';

@Component({
    selector: 'invian-form-select-field',
    templateUrl: './form-select-field.component.html',
    styleUrls: ['./form-select-field.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatButtonModule,
        MatSelectModule,
        MatProgressBarModule,
        ScrollingModule,
        MatChipsModule,
        FormsModule,
        ReactiveFormsModule,
        MatInputModule,
        MatFormFieldModule,
        TranslateModule,
        NgxMatSelectSearchModule,
        InvianCallbackPipe,
        InvianMediaFilesComponent,
    ],
})
export class InvianFormSelectFieldComponent implements AfterViewInit, OnChanges, OnDestroy {
    @ViewChild('virtualScrollOptions', { static: false }) virtualScrollOptions!: CdkVirtualScrollViewport;

    public filterControl: FormControl = new FormControl('');
    public currentDataSource: any[] = [];
    public filteredDataSource: any[] = [];

    private params = {
        offset: 1,
        limit: 20,
    };
    private resultsLength!: number;
    private onDestroy = new Subject<void>();
    private scrollSubscription: Subscription | undefined;

    @Input() selectControl: FormControl | any = new FormControl();
    readonly panelClass = input<string>('');
    readonly label = input<string>('');
    readonly placeholder = input<string>('');
    readonly hint = input<string>('');
    readonly subscriptSizing = input<'fixed' | 'dynamic'>('fixed');
    readonly cleanable = input<boolean>(false);
    readonly multiple = input<boolean>(false);
    readonly searchable = input<boolean>(false);
    @Input() loading = false;
    @Input() fieldConfig!: FieldConfig;
    @Input() serviceParams?: ServiceParams | null;
    @Input() dataSource?: any[] | null;
    @Input() lazy = false;
    readonly disabled = input<boolean>(false);
    readonly tooltip = input<string>('');

    @Output() selectionChange = new EventEmitter<any>();
    @Output() dataSourceChange = new EventEmitter<any>();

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
        if ('disabled' in changes) {
            if (this.disabled()) {
                this.selectControl.disable();
            }
        }

        if (this.serviceParams && this.dataSource) {
            if ('dataSource' in changes) {
                this.currentDataSource = unionBy(this.currentDataSource, this.dataSource, this.fieldConfig.value);
                this.filteredDataSource = cloneDeep(this.currentDataSource);
            }

            if ('serviceParams' in changes) {
                if (!this.lazy) {
                    this.onGetService();
                }

                // Call the function after rendering
                setTimeout(() => {
                    this.setupScrollListener();
                });
            }
        } else {
            // If the dataSource change, the filteredDataSource is reset.
            if ('dataSource' in changes && !isNil(this.dataSource)) {
                this.currentDataSource = cloneDeep(this.dataSource);
                this.filteredDataSource = cloneDeep(this.currentDataSource);
            }

            // If the serviceParams change, the data is reset and the service is called again.
            if ('serviceParams' in changes && !isNil(this.serviceParams)) {
                this.currentDataSource = [];
                this.filteredDataSource = [];

                if (!this.lazy) {
                    this.params.offset = 1;
                    this.onGetService();
                }

                // Call the function after rendering
                setTimeout(() => {
                    this.setupScrollListener();
                });
            }
        }

        if ('selectControl' in changes && !isNil(this.selectControl.value)) {
            this.valuesSearch();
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

    /**
     * Event Initialization
     */
    private initEvents(): void {
        this.selectControl.valueChanges
            .pipe(takeUntil(this.onDestroy), debounceTime(500), distinctUntilChanged())
            .subscribe({
                next: (values: any) => {
                    if (!isNil(values)) {
                        this.valuesSearch();
                    }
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
            this.setupScrollListener();
        }
    }

    private setupScrollListener(): void {
        if (!this.virtualScrollOptions) return;

        if (this.scrollSubscription) {
            this.scrollSubscription.unsubscribe();
        }

        this.scrollSubscription = this.virtualScrollOptions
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

    /**
     * Search for selected values
     */
    private valuesSearch(): void {
        if (this.serviceParams) {
            if (!this.multiple()) {
                if (!find(this.currentDataSource, [this.fieldConfig.value, this.selectControl.value])) {
                    if (isNumber(this.selectControl.value)) {
                        this.getDetailsService(this.selectControl.value);
                        return;
                    }

                    if (isString(this.selectControl.value)) {
                        const params = {
                            contains: {
                                fields: this.fieldConfig.value,
                                text: this.selectControl.value,
                            },
                        };
                        this.onGetService(params, false);
                    }
                }
            } else {
                this.selectControl.value.forEach((each: any) => {
                    if (each && !find(this.currentDataSource, [this.fieldConfig.value, each])) {
                        if (isNumber(each)) {
                            this.getDetailsService(each);
                            return;
                        }

                        if (isString(each)) {
                            const params = {
                                contains: {
                                    fields: this.fieldConfig.value,
                                    text: each,
                                },
                            };
                            this.onGetService(params, false);
                        }
                    }
                });
            }
        }
    }

    private getDetailsService(value: number): void {
        this.loading = true;
        this.generalService.getService(`${this.serviceParams!.route}/${value}`).subscribe({
            next: (response) => {
                const data = response.data;
                if (data) {
                    this.currentDataSource = unionBy(this.currentDataSource, [data], this.fieldConfig.value);
                    this.filteredDataSource = cloneDeep(this.currentDataSource);
                    this.dataSourceChange.emit(this.filteredDataSource);
                    this.changeDetectorRef.detectChanges();
                }
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    public onGetService(params?: any, replaceLength = true): void {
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
        this.currentDataSource = unionBy(this.currentDataSource, response.data, this.fieldConfig.value);

        if (this.filterControl.value) {
            if (this.params.offset === 1) {
                this.filteredDataSource = response.data;
            } else {
                this.filteredDataSource = unionBy(this.filteredDataSource, response.data, this.fieldConfig.value);
            }
        } else {
            this.filteredDataSource = cloneDeep(this.currentDataSource);
        }

        if (replaceLength) {
            this.resultsLength = get(response, 'meta.total', this.currentDataSource.length);
        }

        this.dataSourceChange.emit(this.filteredDataSource);
        this.changeDetectorRef.detectChanges();
        this.loading = false;
    }

    /**
     * Filter applied to a list
     */
    private applyFilter(): any {
        const dataSource = new MatTableDataSource();
        dataSource.data = cloneDeep(this.currentDataSource);

        if (this.fieldConfig.settings?.dataSourceSearchFields) {
            dataSource.filterPredicate = (data: any, filter: string) => {
                return filterPredicate(data, filter, 'include', this.fieldConfig.settings?.dataSourceSearchFields);
            };
        }

        dataSource.filter = this.filterControl.value.trim().toLowerCase();
        this.filteredDataSource = dataSource.filteredData;

        this.dataSourceChange.emit(this.filteredDataSource);
        this.changeDetectorRef.detectChanges();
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
        const value = this.selectControl.value;

        if (this.multiple()) {
            // If it is multiple, it returns the array of objects that match.
            this.selectionChange.emit(
                filterLodash(this.currentDataSource, (data: any) => {
                    return includes(value, get(data, this.fieldConfig.value));
                })
            );
        } else {
            // If it is not multiple, it returns the objects that match.
            this.selectionChange.emit(find(this.currentDataSource, [this.fieldConfig.value, value]));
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
    public onClearSelection(data?: any): void {
        if (data) {
            this.selectControl.setValue(this.selectControl.value.filter((item: any) => item !== data));
        } else {
            this.selectControl.setValue(this.multiple() ? [] : null);
        }

        this.selectControl.markAsTouched();
        this.selectControl.markAsDirty();

        this.onSelectionChange();
    }
}
