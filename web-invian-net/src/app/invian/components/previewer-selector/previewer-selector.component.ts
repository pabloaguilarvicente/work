/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    NgZone,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    TemplateRef,
    ViewChild,
    booleanAttribute,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer } from '@angular/platform-browser';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { PreviewConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Images } from '@invian/pipes/images/images.models';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { Measure, transformMeasure2Pixels } from '@modules/admin/settings/inventory/measures/measures.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { GeneralService } from '@shared/services/general.service';
import { cloneDeep, debounce, get, set } from 'lodash-es';
import { Subject, filter, map, pairwise, takeUntil, throttleTime } from 'rxjs';

@Component({
    selector: 'invian-previewer-selector',
    templateUrl: './previewer-selector.component.html',
    styleUrls: ['./previewer-selector.component.scss'],
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatChipsModule,
        ScrollingModule,
        MatTooltipModule,
        ReactiveFormsModule,
        FormsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianSearchOptionComponent,
        InvianCallbackPipe,
        InvianMapToArrayPipe,
        InvianNumbersPipe,
    ],
})
export class InvianPreviewerSelectorComponent implements AfterViewInit, OnDestroy, OnInit, OnChanges {
    @ViewChild('virtualScrollOptions', { static: false }) virtualScrollOptions!: CdkVirtualScrollViewport;
    @ViewChild('videoPlayer') videoPlayerRef?: ElementRef;
    @ViewChild('menuTriggerRef', { static: false }) c!: ElementRef;
    @ViewChild(MatMenuTrigger) menuTrigger!: MatMenuTrigger;

    /** Stores the form control of the selector */
    @Input() selectionControl: FormControl | any = new FormControl();

    /** Stores the template of the option body */
    @Input() optionBody?: TemplateRef<any>;

    /** Type of the preview selector */
    @Input() type: 'button' | 'selector' | 'field' = 'selector';

    /** Stores the label of the selector */
    @Input() label = 'templates.select';

    /** Stores the key of the image path and type, and the default type */
    @Input() previewConfig!: PreviewConfig;

    /** Service params to fetch data */
    @Input() serviceParams!: ServiceParams;

    /** Store the data source that comes from the parent component */
    @Input() dataSource: any[] = [];

    /** Indicates if the filter should have a lazy load behavior */
    @Input() set lazy(value: boolean) {
        this.menuOpened = !value;
    }

    @Input() searchable = true;

    /** Indicates if the selector is multiple */
    @Input({ transform: booleanAttribute }) multiple = false;

    /** Indicates if the selector is disabled */
    @Input() disabled = false;

    /** Indicates if the preview has to be shown */
    @Input() showPreview = true;

    /** Indicates if the selected options should be shown */
    @Input() showSelected = false;

    /** Indicates if the number of columns is 1 or 2 */
    @Input() columns: 1 | 2 = 1;

    /** Max height of the menu */
    @Input() maxHeight = 697;

    /** Measure to calculate the aspect ratio of the images */
    @Input() set measure(value: Measure) {
        if (value) {
            const measurePx = transformMeasure2Pixels(value, 300);
            this.aspectRatioWidth = measurePx.width;
            this.aspectRatioHeight = measurePx.height;
        }
    }

    /** Emits the selected options */
    @Output() selectedChange = new EventEmitter<any[]>();

    public aspectRatioWidth?: number;
    public aspectRatioHeight?: number;

    /** Stores selected elements */
    public selected = new Map<number, any>();

    /** Indicates if the data is loading or not */
    public loading = true;

    /** Stores the real total of elements */
    public total = 0;

    /** Stores the total of elements shown */
    private resultsLength = 0;

    /** Stores the filtered data source */
    public filteredDataSource: any[] = [];

    /** Stores the hovered element */
    public hovered: any | null;

    /** Stores the first label displayed */
    public firstLabel = this.label;

    /** Stores the file types */
    public readonly fileTypes: typeof FileTypes = FileTypes;

    public isRequired = false;

    /**
     * Indicates if the menu was open or not. If true, services will be loaded */
    public menuOpened = true;

    /** Stores the pagination params */
    private pagination = {
        offset: 1,
        limit: 20,
    };

    /** Indicates that fetch was made for the first time */
    private firstFetch = true;

    /** Indicates that the fetch was made by a search */
    private searchFlag = false;

    /** Unsubscribe from all subscriptions */
    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        private ngZone: NgZone,
        private generalService: GeneralService,
        private domSanitizer: DomSanitizer
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.firstLabel = this.label;

        if (!this.serviceParams) {
            this.menuOpened = true;
            this.loading = false;
            this.firstFetch = false;

            this.filteredDataSource = this.transformFilteredDataSource(this.dataSource);
            this.total = this.resultsLength = this.filteredDataSource.length;

            return;
        }

        if (this.menuOpened) this.getDataFromService();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('selectControl' in changes) {
            this.isRequired = this.selectionControl.hasValidator(Validators.required);
        }

        if (changes['dataSource']?.currentValue) {
            this.filteredDataSource = this.transformFilteredDataSource(this.dataSource);
            this.total = this.resultsLength = this.filteredDataSource.length;
        }
    }

    ngAfterViewInit(): void {
        if (!this.serviceParams) return;

        this.virtualScrollOptions
            .elementScrolled()
            .pipe(
                takeUntil(this.onDestroy),
                map(() => this.virtualScrollOptions.measureScrollOffset('bottom')),
                pairwise(),
                filter(([previousScroll, currentScroll]) => currentScroll < previousScroll && currentScroll < 124),
                throttleTime(200)
            )
            .subscribe(() => {
                this.ngZone.run(() => {
                    if (
                        !this.loading &&
                        this.filteredDataSource.length < Math.ceil(this.resultsLength / this.columns)
                    ) {
                        this.pagination.offset += 1;
                        this.searchFlag = false;
                        this.getDataFromService();
                    }
                });
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the data from the indicated service
     * @param scrollToTop : boolean - Indicates if it is necessary to scroll to the top
     * @returns
     */
    private getDataFromService(scrollToTop = false): void {
        if (!this.serviceParams?.route) {
            return;
        }

        const defaultParams: QueryParams = {
            ...this.serviceParams.params,
            offset: this.pagination.offset,
            limit: this.pagination.limit,
        };

        if (!defaultParams.sort) {
            defaultParams.sort = {
                created_at: SortDirection.DESC,
            };
        }

        this.loading = true;
        this.generalService
            .getService<any[]>(this.serviceParams.route, defaultParams)
            .subscribe((response: PaginatedResponse<any>) => {
                this.resultsLength = response.meta?.total ?? response.data.length;
                if (this.firstFetch) this.total = this.resultsLength;

                if (this.searchFlag) {
                    this.filteredDataSource = this.transformFilteredDataSource(response.data);
                    if (this.virtualScrollOptions && scrollToTop) {
                        setTimeout(() => {
                            this.virtualScrollOptions.scrollToOffset(0);
                        });
                    }
                } else {
                    this.filteredDataSource = [
                        ...this.filteredDataSource,
                        ...this.transformFilteredDataSource(response.data),
                    ];
                }
                this.menuOpened = true;
                this.firstFetch = false;
                this.loading = false;
            });
    }

    /**
     * If there are two columns, it transforms the data source to be displayed in two columns
     * @param filteredDataSource : any[] - The filtered data source
     * @returns any[] - The transformed data source
     */
    private transformFilteredDataSource(filteredDataSource: any[]): any[] {
        if (this.columns === 1) {
            return filteredDataSource.filter((item) => item !== undefined);
        }

        const transformedDataSource: any[] = [];

        for (let i = 0; i < filteredDataSource.length; i += 2) {
            transformedDataSource.push(filteredDataSource.slice(i, i + 2));
        }

        return transformedDataSource.filter((item) => item !== undefined);
    }

    /**
     * Updates the form control with the selected values
     */
    private updateFormControl(): void {
        if (this.multiple) {
            this.selectionControl.setValue(Array.from(this.selected.values()));
        } else {
            this.selectionControl.setValue(Array.from(this.selected.values())[0]);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handles the search event
     * @param search : string | null - The search string
     */
    public getSearch(search: string | null): void {
        if (!this.serviceParams) return;

        this.hovered = null;
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', search));
        this.searchFlag = true;

        this.pagination.offset = 1;

        this.getDataFromService(true);
    }

    /**
     * Marks an option as selected or unselected
     * @param option : any - The option to be selected
     * @param event : MouseEvent - The event that triggered the selection
     */
    public toggleSelectOption(option: any, event: MouseEvent): void {
        event.stopPropagation();

        if (!this.multiple) this.selected.clear();

        if (this.selected.has(option.id)) {
            this.selected.delete(option.id);
            this.label = this.multiple ? this.label : this.firstLabel;
        } else {
            this.selected.set(option.id, option);
            this.label = this.multiple ? this.label : option.name;
        }
        this.updateFormControl();
    }

    /**
     * Set the data of the hovered option for the preview
     */
    public togglePreview = debounce(
        (item?: any) => {
            if (this.hovered?.id === item?.id) return;

            if (item && this.showPreview) {
                this.hovered = item;

                const imagePath = this.getValue(this.hovered, this.previewConfig.path ?? 'path');

                const videoPlayer: HTMLVideoElement = this.videoPlayerRef?.nativeElement;

                let type: FileTypes | null = this.getValue(this.hovered, this.previewConfig.type ?? 'type');

                if (!type) type = Files.getType(imagePath) ?? this.fileTypes.image;

                switch (type) {
                    case FileTypes.image:
                        this.hovered.image_url = cloneDeep(BaseUrl.format(Images.resize(imagePath, 'l')));
                        break;
                    case FileTypes.video:
                        this.hovered.video_url = BaseUrl.format(imagePath);
                        this.hovered.image_url = BaseUrl.format(
                            Images.resize(Files.setExtension(imagePath, '.jpg'), 'm')
                        );
                        this.hovered.gif_url = BaseUrl.format(Files.setExtension(imagePath, '.gif'));

                        if (videoPlayer) {
                            videoPlayer.setAttribute('src', this.hovered.video_url);
                            videoPlayer.load();
                        }
                        break;
                    case FileTypes.html:
                        this.hovered.safe_url = this.domSanitizer.bypassSecurityTrustResourceUrl(
                            BaseUrl.format(imagePath)
                        );
                        break;
                }

                return;
            }

            this.hovered = null;
        },
        200,
        {
            leading: false,
            trailing: true,
        }
    );

    /**
     * Clears all the selected options or a specific one
     * @param option : any - The option to be cleared
     */
    public onClearSelection(option?: any): void {
        if (!option) {
            this.selected.clear();
        } else if (this.selected.has(option.id)) {
            this.selected.delete(option.id);
        }
        this.updateFormControl();
    }

    public onMenuOpened(): void {
        if (this.disabled) return;
        if (!this.menuOpened) {
            this.getDataFromService();
        }
    }

    public emitValues(): void {
        this.hovered = null;
        this.selectedChange.emit(Array.from(this.selected.values()));

        this.selected.clear();
    }

    public cancel(closeMenu = true): void {
        this.hovered = null;
        this.selected.clear();
        if (closeMenu) this.menuTrigger.closeMenu();
    }

    public getValue(data: any, value: string): any {
        if (!data) return null;

        return get(data, value);
    }

    public getColors(status: boolean): string {
        if (status) {
            return 'mdc-button--unelevated mat-mdc-unelevated-button';
        } else {
            return 'mdc-button--outlined mat-mdc-outlined-button';
        }
    }
}
