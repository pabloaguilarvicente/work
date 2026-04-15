/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ContentChild,
    EventEmitter,
    Input,
    NgZone,
    OnChanges,
    OnDestroy,
    Output,
    SimpleChanges,
    TemplateRef,
    ViewChild,
    ViewEncapsulation,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer } from '@angular/platform-browser';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { ChildrenArtVisualizerComponent } from '@invian/components/selector-with-preview/children-art-visualizer/children-art-visualizer.component';
import { filterPredicate } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { ImageSizes, Images } from '@invian/pipes/images/images.models';
import { Dimension } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { ChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams } from '@shared/models/query-params';
import { GeneralService } from '@shared/services/general.service';
import { cloneDeep, debounce, get, set } from 'lodash-es';
import { NgxMatSelectSearchModule } from 'ngx-mat-select-search';
import { Subject, debounceTime, distinctUntilChanged, filter, map, pairwise, takeUntil, tap, throttleTime } from 'rxjs';

@Component({
    selector: 'invian-selector-with-preview',
    templateUrl: './selector-with-preview.component.html',
    styleUrls: ['./selector-with-preview.component.scss'],
    encapsulation: ViewEncapsulation.None,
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
        MatSelectModule,
        NgxMatSelectSearchModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianCallbackPipe,
        ChildrenArtVisualizerComponent,
    ],
})
export class InvianSelectorWithPreviewComponent implements AfterViewInit, OnChanges, OnDestroy {
    /**
     * Store the current data source to be displayed
     */
    private _currentDataSource: any[] = [];
    private isScrolling = false;
    private onDestroy = new Subject<void>();
    private params: QueryParams = {
        offset: 1,
        limit: 20,
    };
    private scrollingTimeout: ReturnType<typeof setTimeout> | null = null;

    /**
     * Store options that has been selected after saving
     */
    protected alreadySelectedOptions: any[] = [];
    /**
     * Store the file types
     */
    protected fileTypes = FileTypes;
    /**
     * Form control for the search
     */
    protected filterControl: FormControl = new FormControl();
    /**
     * Store the first selected option. It's used to be shown on the selector button instead of the label
     */
    protected firstSelectedOption?: string;
    /**
     * Flag to show the loading skeleton
     */
    protected loading = false;
    /**
     * Flag to indicates if the menu is opened. It's used to control the lazy loading
     */
    protected menuOpened = false;
    /**
     * Store the option data that is currently opened in the previewer
     */
    protected optionOpened?: any;
    /**
     * Store the previewer aspect ratio
     */
    protected previewerAspect?: Dimension;
    /**
     * Store the results length to be used in the virtual scroll and to be displayed in the selector
     */
    protected resultsLength = 0;

    /**
     * The template to be used to display the options on the selector. It's declared in the parent component
     */
    @ContentChild('itemTemplate', { static: true }) itemTemplate!: TemplateRef<any>;

    /**
     * The data source to be displayed
     */
    @Input() module: PlatformRole = 'media_owner';
    /**
     * The data source to be displayed
     */
    @Input() dataSource?: any[] = [];
    /**
     * Flag to indicate if the options can be selected or not
     */
    @Input() disabled = false;
    /**
     * Tooltip to be shown if the selector is disabled
     */
    @Input() tooltip = '';
    /**
     * Flag to indicates if the options will be kept selected after saving
     */
    @Input() keepSelectedOptions = false;
    /**
     * The label to be displayed on the selector button
     */
    @Input() label?: string;
    /**
     * Flag to indicates if selector will be lazy
     * If true, the data source will be loaded only when the menu is opened
     * If false, the data source will be loaded when the component is initialized
     */
    @Input() lazy = true;
    /**
     * Flag to indicates if it is possible to select multiple options
     */
    @Input() multiple = false;
    /**
     * Configurations for the previewer
     * @see PrevizualitationConfig
     */
    @Input() previewConfig!: PrevizualitationConfig;
    /**
     * The form control for the selector. Store the selected options
     */
    @Input() selectControl: FormControl | any = new FormControl();
    /**
     * The service parameters to be used to get the data source
     */
    @Input() serviceParams?: ServiceParams;
    /**
     * The size of images to be displayed in the options of the selector
     */
    @Input() size: keyof typeof ImageSizes = ImageSizes.xs;
    /**
     * Dimensions of the previewer. Used to compare the art with the face dimensions
     */
    @Input() dimension?: Dimension;

    /**
     * Emit the selected values
     */
    @Output() selectionChange = new EventEmitter<any | any[]>();

    /**
     * The trigger for the sort menu. It is used to open and close the menu
     */
    @ViewChild('menuTrigger', { static: false }) mainTrigger?: MatMenuTrigger;
    /**
     * The virtual scroll options. It is used to handle the scrolling event
     */
    @ViewChild('virtualScrollOptions', { static: false }) virtualScrollOptions!: CdkVirtualScrollViewport;

    /**
     * The trigger for the previewer. It is used to open and close the previewer
     */
    public currentPreviewerTrigger: MatMenuTrigger | null = null;
    /**
     * Flag that indicates that the mouse user is over the modal previewer
     */
    public isMouseOverPreviewer = false;
    /**
     * The debounce function to open the previewer
     */
    public openPreviewerDebounce = debounce(this.openPreviewer, 400, {
        leading: false,
        trailing: true,
    });
    /**
     * Map that stores the selected options
     */
    public selectedOptions = new Map<number, any>();

    get currentDataSource(): any[] {
        return this._currentDataSource;
    }

    set currentDataSource(value: any[]) {
        this._currentDataSource = value;
        this.checkIfPreviewConfigIsValid();
    }

    /**
     * Constructor
     */
    constructor(
        private ngZone: NgZone,
        private generalService: GeneralService,
        private domSanitizer: DomSanitizer
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['dataSource']?.currentValue) {
            this.currentDataSource = changes['dataSource'].currentValue;
        }

        if (changes['serviceParams']?.currentValue) {
            this.onGetService();
        }

        if (changes['previewConfig']?.currentValue) {
            this.computePreviewerAspect();
        }
    }

    ngAfterViewInit(): void {
        this.initEvents();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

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

    public onMenuClosed(): void {
        this.currentPreviewerTrigger?.closeMenu();
        this.currentPreviewerTrigger = null;
        this.filterControl.setValue(null);
    }

    /**
     * Clear the selected options, and emit null
     */
    public onCancel(): void {
        this.selectControl.setValue(null);
        this.selectionChange.emit(null);

        if (!this.keepSelectedOptions) {
            this.selectedOptions.clear();
            this.alreadySelectedOptions = [];
            this.mainTrigger?.closeMenu();
            return;
        }

        this.selectedOptions = new Map(this.alreadySelectedOptions.map((option) => [option.id, option]));
        this.mainTrigger?.closeMenu();
    }

    /**
     * Open the menu if it is not opened yet
     */
    public onMenuOpened(): void {
        if (this.menuOpened) return;
        this.menuOpened = true;

        if (this.lazy) {
            this.onGetService();
        }
    }

    /**
     * Store the options that has been selected
     * @param option : any - The option that was clicked
     */
    public onOptionClick(option: any): void {
        if (this.previewConfig.disabled?.(option)) return;

        // If multiple, we wait fot the user to click on the accept button
        if (this.multiple) {
            if (this.selectedOptions.has(option.id)) {
                this.selectedOptions.delete(option.id);
            } else {
                this.selectedOptions.set(option.id, option);
            }
            this.firstSelectedOption = Array.from(this.selectedOptions.values())[0]?.name;
        }
        // If single, we store the option and emit the selected values
        else {
            this.selectControl.setValue(option);
            this.selectionChange.emit(option);
            this.mainTrigger?.closeMenu();
        }
    }

    /**
     * Store the selected options in the form control and emit the selected values
     */
    public onSave(): void {
        this.selectControl.setValue(Array.from(this.selectedOptions.values()));
        this.selectionChange.emit(Array.from(this.selectedOptions.values()));

        if (!this.keepSelectedOptions) {
            this.selectedOptions.clear();
            this.alreadySelectedOptions = [];
            this.mainTrigger?.closeMenu();
            return;
        }

        this.alreadySelectedOptions = Array.from(this.selectedOptions.values());
        this.mainTrigger?.closeMenu();
    }

    /**
     * Determine if the option should open a previewer
     * @param option : any - The option that is being hovered
     * @returns boolean - If the previewer should be opened
     */
    public shouldOpenPreviewer(option: any): boolean {
        return (
            this.optionOpened &&
            this.optionOpened.id === option.id &&
            this.optionOpened._previewType === get(option, this.previewConfig.imageProperties.type) &&
            this.mainTrigger?.menuOpen
        );
    }

    /**
     * Close the previewer and reset the option opened data
     * @param trigger : MatMenuTrigger | null - The trigger that is active
     */
    protected closePreviewer(trigger: MatMenuTrigger | null): void {
        setTimeout(() => {
            if (this.isMouseOverPreviewer || !trigger) return;

            this.optionOpened = undefined;
            trigger.closeMenu();
        });
    }

    /**
     * Open the previewer with the option hovered.It will not open nothing if is scrolling, if the option
     * is disabled (check preview config) or if the option is an image and has no path
     * @param trigger : MatMenuTrigger - The trigger that is going to be activated
     * @param data : any - The data that is going to be previewed
     */
    protected openPreviewer(trigger: MatMenuTrigger, data: any): void {
        if (this.isScrolling || !this.mainTrigger?.menuOpen) return;

        this.currentPreviewerTrigger = trigger;
        if (this.previewConfig.disabled?.(data)) return;

        if (
            get(data, this.previewConfig.imageProperties.type) === FileTypes.image &&
            Files.isANoImagePath(get(data, this.previewConfig.imageProperties.path) as string)
        ) {
            return;
        }

        this.optionOpened = data;

        switch (get(data, this.previewConfig.imageProperties.type)) {
            case FileTypes.image:
                set(
                    this.optionOpened,
                    '_previewPath',
                    BaseUrl.format(Images.resize(get(data, this.previewConfig.imageProperties.path), ImageSizes.m))
                );
                break;

            case FileTypes.video:
                set(
                    this.optionOpened,
                    '_previewPath',
                    BaseUrl.format(get(data, this.previewConfig.imageProperties.path))
                );
                break;

            case FileTypes.html:
                set(
                    this.optionOpened,
                    '_previewPath',
                    this.domSanitizer.bypassSecurityTrustResourceUrl(
                        BaseUrl.format(get(data, this.previewConfig.imageProperties.path))
                    )
                );
                break;
        }

        set(this.optionOpened, '_previewType', get(data, this.previewConfig.imageProperties.type));
        set(this.optionOpened, '_previewParentId', get(data, this.previewConfig.imageProperties.id || 'id'));

        this.optionOpened = cloneDeep(this.optionOpened);
        setTimeout(() => {
            if (this.optionOpened?.['_previewType']) {
                trigger.openMenu();
            }
        });
    }

    protected childrenArtsSavedMap: Map<string, ChildrenArt[]> = new Map<string, ChildrenArt[]>();

    public saveChildrenArtLoaded(childrenArts: ChildrenArt[], optionOpened: any): void {
        this.childrenArtsSavedMap.set(optionOpened['_previewParentId'], childrenArts);
    }

    private applyFilter(): void {
        if (!this.dataSource || !this.previewConfig.dataSourceSearchFields) return;
        const dataSource = new MatTableDataSource();
        dataSource.data = cloneDeep(this.dataSource);

        dataSource.filterPredicate = (data: any, filter: string) => {
            return filterPredicate(data, filter, 'include', this.previewConfig.dataSourceSearchFields);
        };

        dataSource.filter = (this.filterControl.value ?? '').trim().toLowerCase();
        this.currentDataSource = dataSource.filteredData;
    }

    private checkIfPreviewConfigIsValid(): void {
        if (
            this.previewConfig.imageProperties.type &&
            this.currentDataSource.length > 0 &&
            !get(this.currentDataSource, '0.' + this.previewConfig.imageProperties.type)
        ) {
            throw new Error('The previewConfig.imageProperties.type is not valid');
        }

        if (
            this.previewConfig.imageProperties.path &&
            this.currentDataSource.length > 0 &&
            !get(this.currentDataSource, '0.' + this.previewConfig.imageProperties.path)
        ) {
            throw new Error('The previewConfig.imageProperties.path is not valid');
        }
    }

    private computePreviewerAspect(): void {
        if (!this.dimension) return;

        if (this.dimension.width > this.dimension.height) {
            const multiplier = 400 / this.dimension.width;
            this.previewerAspect = { width: 400, height: this.dimension.height * multiplier };
        } else {
            const multiplier = 300 / this.dimension.height;
            this.previewerAspect = { width: this.dimension.width * multiplier, height: 300 };
        }
    }

    private initEvents(): void {
        this.filterControl.valueChanges
            .pipe(takeUntil(this.onDestroy), debounceTime(500), distinctUntilChanged())
            .subscribe({
                next: () => {
                    if (!this.serviceParams) {
                        this.applyFilter();
                    } else {
                        this.params.offset = 1;

                        set(this.params, 'contains.text', this.filterControl.value);
                        this.onGetService(true);
                    }
                },
            });

        if (this.serviceParams) {
            this.virtualScrollOptions
                .elementScrolled()
                .pipe(
                    takeUntil(this.onDestroy),
                    tap(() => {
                        this.isScrolling = true;

                        if (this.scrollingTimeout) {
                            clearTimeout(this.scrollingTimeout);
                        }

                        this.scrollingTimeout = setTimeout(() => {
                            this.ngZone.run(() => {
                                this.isScrolling = false;
                            });
                        }, 300);
                    }),
                    map(() => this.virtualScrollOptions.measureScrollOffset('bottom')),
                    pairwise(),
                    filter(([previousScroll, currentScroll]) => currentScroll < previousScroll && currentScroll < 240),
                    throttleTime(200)
                )
                .subscribe(() => {
                    this.ngZone.run(() => {
                        if (!this.loading && this.currentDataSource.length < this.resultsLength) {
                            this.params.offset! += 1;
                            this.onGetService();
                        }
                    });
                });
        }
    }

    private onGetService(isSearching = false): void {
        if ((this.lazy && !this.menuOpened) || !this.serviceParams) return;
        this.currentPreviewerTrigger?.closeMenu();

        this.loading = true;

        this.params = {
            ...this.params,
            ...this.serviceParams.params,
        };

        this.generalService.getService(this.serviceParams.route, this.params).subscribe({
            next: (response: any) => {
                this.loading = false;
                this.resultsLength = response.total;

                if (isSearching) {
                    this.currentDataSource = response.data;

                    this.virtualScrollOptions.scrollToIndex(0);
                    return;
                }

                this.currentDataSource = this.currentDataSource.concat(response.data);
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
