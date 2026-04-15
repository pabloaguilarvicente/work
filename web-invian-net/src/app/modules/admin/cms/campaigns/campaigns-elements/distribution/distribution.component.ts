/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
    AfterViewInit,
    Component,
    effect,
    OnDestroy,
    OnInit,
    QueryList,
    signal,
    ViewChild,
    ViewChildren,
    ViewEncapsulation,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import { computeFaceAvailabilityData } from '@invian/components/availability/availability-progress/availability.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import {
    CampaignArt,
    CampaignArtDates,
} from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { ArtSchedulerComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.component';
import { removeDatesFromSchedule } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { ArtSchedulerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { ArtSchedulerStore } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/store/art-scheduler-store.service';
import { CustomReproductionsFacadeService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions-facade.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { ArtCustomDurationComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.component';
import { ArtCustomDurationService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import { DistributionArtsListComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.component';
import { parseArtDurations } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { ArtsManagerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-manager.service';
import { TotalInputComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/total-input/total-input.component';
import { WarningIncompatibilitiesDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/warning-incompatibilities-dialog/warning-incompatibilities-dialog.component';
import { CpmPerDayDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.component';
import { CpmPerDayDialogData } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import {
    QuickArtActionsData,
    QuickArtActionsDialogComponent,
    QuickArtActionsFormGroupValue,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution-criteria/distribution-criteria.component';
import {
    CampaignFaceAndAvailability,
    CampaignFaceArtDates,
    CampaignFaceArtRequest,
    CampaignFacesWithArts,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import {
    SDAvailabilityIncompatibilities,
    SDSaleValueData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { getArtDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import {
    CampaignFace,
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
    GroupedFaces,
    GROUPING_TYPES,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    ART_SCHEDULER_SETUP,
    ArtSetup,
    Campaign,
    CampaignSettings,
} from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { UnitRestriction } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.model';
import { UnitRestrictionsService } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { filter, isArray, isEmpty, isNil, mapValues, partition } from 'lodash';
import { cloneDeep, findIndex, groupBy, isNull, isUndefined, set, sumBy } from 'lodash-es';
import {
    catchError,
    firstValueFrom,
    forkJoin,
    from,
    map,
    Observable,
    of,
    map as rxjsmap,
    Subject,
    switchMap,
    take,
    takeUntil,
    tap,
    throwError,
    zip,
} from 'rxjs';

interface DistributionPendingRequest {
    unassignFaces: null | number[];
    assignFaces: boolean;
    assignArts: boolean;
    unassignArts: boolean;
}

@Component({
    selector: 'campaigns-distribution',
    templateUrl: './distribution.component.html',
    styleUrls: ['distribution.component.scss'],
    encapsulation: ViewEncapsulation.None,
    animations: [
        fuseAnimations,
        trigger('rotationAnimation', [
            state('true', style({ transform: 'rotate(0)' })),
            state('false', style({ transform: 'rotate(180deg)' })),
            transition('true <=> false', animate('300ms ease-in-out')),
        ]),
    ],
    imports: [
        NgClass,
        AsyncPipe,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianHideOptionComponent,
        InvianSearchOptionComponent,
        InvianCallbackPipe,
        InvianTableComponent,
        InvianPreviewArtInFaceComponent,
        // Components
        ArtSchedulerComponent,
        ArtCustomDurationComponent,
        DistributionArtsListComponent,
        TotalInputComponent,
        MatChipsModule,
    ],
})
export class DistributionComponent implements OnInit, AfterViewInit, OnDestroy {
    /**
     * Indicates if the color legend is hidden or not
     * @belongs
     */
    public isColorLegendHidden = false;
    /**
     * Indicates if the current tab is active or not
     * @belongs
     */
    private isActive = false;
    /**
     * Subject to handle the destroy event of the component
     * @belongs
     */
    private onDestroy = new Subject<void>();
    /**
     * Stores values of the pending requests. Optimization purposes. Only performs a request if the tab is active
     * in this component.
     * @belongs
     */
    private pendingRequest: DistributionPendingRequest = {
        unassignFaces: null,
        assignFaces: false,
        assignArts: false,
        unassignArts: false,
    };
    /**
     * Makes a copy of the FaceSaleTypeDictionary constant
     * @belongs
     */
    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;
    /**
     * Array of arts assigned and scheduled to the campaign.
     * Used to fullfill the list of arts to assign to the faces
     */
    protected arts: CampaignArtDates[] = [];
    protected campaign: Campaign | null = null;
    protected campaignSettings!: CampaignSettings;
    /**
     * NOTE: This only store what is saved on the API
     * Map of the distribution of the faces
     * key: campaign_face_id
     * value: CampaignFaceArtDates[]
     */
    protected facesDistribution: Map<number, CampaignFaceArtDates[]> = new Map<number, CampaignFaceArtDates[]>();
    /**
     * Form group of the component used to handle the filters
     */
    protected formGroup!: FormGroup;
    protected groupedFaces: GroupedFaces[] = [];
    /**
     * A filter by Grouping types of the table
     */
    protected groupingTypes = GROUPING_TYPES;
    protected groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };
    /**
     * The search text
     */
    protected search: string | null = null;
    protected timeInDays = '';
    /**
     * View mode of the table
     */
    protected viewMode: 'grid' | 'list' | 'preview' | 'grouped' = 'list';

    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public faceTags = new Map<number, FaceTag[]>();
    public unitsRestrictions = new Map<number, UnitRestriction[]>();
    /**
     * Columns of the table
     */
    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: false,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'address', label: 'address.label' },
            cell: 'face.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: false },
        },
        {
            header: { key: 'tags', label: 'tags.label' },
            cell: 'tags',
            type: 'template',
            sortable: false,
            hide: { label: 'tags.label', visible: false },
        },
        {
            header: { key: 'restriction', label: 'restriction.label' },
            cell: 'restriction',
            type: 'template',
            sortable: false,
            hide: { label: 'restriction.label', visible: false },
        },
        {
            header: { key: 'arts', label: 'art.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true, hideable: false },
        },
        {
            header: { key: 'art_minimum_duration', label: 'arts_minimum_duration.label' },
            cell: 'art_minimum_duration',
            type: 'template',
            sortable: false,
            hide: { label: 'arts_minimum_duration.label', visible: false, hideable: false },
        },
        {
            header: { key: 'days', label: 'programming.label' },
            cell: 'days',
            type: 'template',
            sortable: false,
            hide: { label: 'programming.label', visible: false, hideable: false },
        },
        {
            header: { key: 'cpm', label: 'reproductions.label' },
            cell: 'cpm',
            type: 'template',
            sortable: false,
            hide: { label: 'reproductions.label', visible: true, hideable: false },
        },
        {
            header: { key: 'requests-loading', label: '' },
            cell: 'requests-loading',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true, hideable: false },
        },
    ];
    /**
     * Current distribution type selected
     */
    public currentDistributionType = FaceGroupingType.FACE;
    public dataSource: CampaignFacesWithArts[] = [];
    public fileTypes: typeof FileTypes = FileTypes;

    /**
     * Indicates if the component is loading or not
     */
    public loading = {
        table: true,
        rows: new Map<number, { pending: number; ok: number; error: HttpErrorResponse[]; errorMessage: string }>(),
        submit: signal(false),
    };
    public missingArtsFromFaceMap = this.artsManagerService.missingArtsFromFaceMap;

    public previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'art.id',
            path: 'art.path',
            type: 'art.type',
            alt: (data: any) => data.art.name,
            artServiceType: 'art',
        },
        dataSourceSearchFields: ['art.name'],
    };
    public resultsLength = 0;
    /**
     * Sort object of the table
     */
    public sort: Sort = {
        active: 'id',
        direction: SortDirection.DESC,
    };

    public secondsMessages: Record<string, Record<string, SDSaleValueData> | undefined> = {};
    public recommendedMessages: Record<number, Record<number, SDSaleValueData> | undefined> = {};
    private pageLoadResolver: (() => void) | null = null;
    @ViewChildren('artList') artListArr!: QueryList<DistributionArtsListComponent>;

    private dataLoaded$ = new Subject<void>();
    private viewReady$ = new Subject<void>();
    private syncSub: any;

    public readonly origins = Origin;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private translationService: TranslateService,
        private invianMessages: InvianMessagesService,
        private campaignService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignFaceService: CampaignsFacesService,
        private campaignsDistributionService: CampaignsDistributionService,
        private unitsFacesService: UnitFacesService,
        private faceTagsService: FaceTagsService,
        public stepperService: StepperService,
        public distributionSales: SalesDistributionService,
        private availabilityService: AvailabilityService,
        private artsManagerService: ArtsManagerService,
        private artSchedulerStore: ArtSchedulerStore,
        private artSchedulerService: ArtSchedulerService,
        private customReproductionsFacadeService: CustomReproductionsFacadeService,
        private artCustomDuration: ArtCustomDurationService,
        private artsService: ArtsService,
        private unitsRestrictionsService: UnitRestrictionsService
    ) {
        this.formGroup = new FormGroup({
            range_dates: new FormControl(''),
            grouping_type: new FormControl('faces'),
            sale_type: new FormControl<FaceSaleType>(FaceSaleType.SLOT),
            art_setup: new FormControl<ArtSetup>(ArtSetup.AUTOMATIC),
            object_fit: new FormControl('contain'),
        });

        this.formGroup.controls['range_dates'].disable();

        this.formGroup.controls['art_setup'].valueChanges
            .pipe(takeUntil(this.onDestroy))
            .subscribe((value: ArtSetup) => {
                const changeLoading = !this.loading.submit();

                if (changeLoading) this.loading.submit.set(true);

                if (ART_SCHEDULER_SETUP.includes(value)) {
                    this.artSchedulerService.restart();
                    this.loading.submit.set(true);

                    this.artSchedulerService
                        .initSchedules(this.dataSource, this.campaign!.start_date, this.campaign!.finish_date)
                        .subscribe({
                            next: () => {
                                this.loading.submit.set(false);
                            },
                        });
                }

                const columnIndex = this.columns.findIndex((column) => column.cell === 'art_minimum_duration');

                if (columnIndex === -1) {
                    if (changeLoading) this.loading.submit.set(false);
                    return;
                }

                setTimeout(() => {
                    this.columns = cloneDeep(set(this.columns, `${columnIndex}.hide.visible`, value === 'manual'));
                });

                const columnProgrammingIndex = this.columns.findIndex((column) => column.cell === 'days');

                if (columnProgrammingIndex === -1) {
                    if (changeLoading) this.loading.submit.set(false);
                    return;
                }

                setTimeout(() => {
                    this.columns = cloneDeep(
                        set(this.columns, `${columnProgrammingIndex}.hide.visible`, ART_SCHEDULER_SETUP.includes(value))
                    );

                    if (!ART_SCHEDULER_SETUP.includes(value)) {
                        if (changeLoading) this.loading.submit.set(false);
                    }
                });
            });

        this.formGroup.controls['sale_type'].valueChanges.subscribe((value) => {
            this.setCmsHeaderTable(value);
            this.distributionSales.setSaleType(value, this.dataSource);
            if (this.campaignSettings && !this.campaignSettings.editable.distribution) {
                this.distributionSales.disable();
            }
        });

        this.formGroup.controls['sale_type'].setValue(FaceSaleType.SLOT);

        this.artsManagerService.onMapChanges.pipe(takeUntil(this.onDestroy)).subscribe((missingArtsFromFaceMap) => {
            if (!missingArtsFromFaceMap) return;

            this.missingArtsFromFaceMap = missingArtsFromFaceMap;
        });

        effect(() => {
            if (this.loading.submit()) {
                this.distributionSales.disable();

                this.formGroup.controls['art_setup'].disable({
                    emitEvent: false,
                    onlySelf: true,
                });
                this.formGroup.controls['sale_type'].disable({
                    emitEvent: false,
                    onlySelf: true,
                });
            } else {
                this.distributionSales.enable();

                this.formGroup.controls['art_setup'].enable({
                    emitEvent: false,
                    onlySelf: true,
                });
                this.formGroup.controls['sale_type'].enable({
                    emitEvent: false,
                    onlySelf: true,
                });
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.campaignService.setCampaignSettingsByKey('fullfilled.distribution', true);

        this.campaignService.tab$.pipe(takeUntil(this.onDestroy)).subscribe((tab) => {
            this.isActive = tab === 'distribution';

            if (this.isActive) {
                Object.entries(this.pendingRequest).forEach(([key, value]) => {
                    if (!value) {
                        return;
                    }

                    this.handleDataControllers(key as keyof DistributionPendingRequest);

                    if (key === 'unassignFaces') {
                        this.pendingRequest['unassignFaces'] = null;
                    } else if (key === 'assignFaces' || key === 'assignArts' || key === 'unassignArts') {
                        this.pendingRequest[key] = false;
                    }
                });
            }
        });

        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign || !this.newRequestHaveRelevantChanges(campaign)) return;

            this.campaign = campaign;
            this.updateCampaignRangeDates(campaign.start_date, campaign.finish_date);

            this.formGroup.controls['sale_type'].setValue(campaign.settings.sale_type as FaceSaleType);
            this.distributionSales.saleType = campaign.settings.sale_type as FaceSaleType;
            this.formGroup.controls['art_setup'].setValue(campaign.settings.art_configuration as ArtSetup);
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });

        if (this.campaignSettings.mode === 'create') {
            this.fetchDataSource(true, false, true).subscribe();
        } else {
            this.campaignsDistributionService.distribution.pipe(take(1)).subscribe((distribution) => {
                if (isNull(distribution)) {
                    this.fetchDataSource(true, true, true).subscribe();
                    return;
                }

                this.facesDistribution = distribution;
                this.fetchDataSource(true, false, true).subscribe();
            });
        }

        // Start listening to actions of the face tab
        this.handleFaceControllers();

        // Start listening to actions of the art tab
        this.handleArtsControllers();

        // Handle the grouping distribution type change. Note: This is still a work in progress
        this.handleGroupingTypeChange();

        this.distributionSales.secondsUpdateEvent.pipe(takeUntil(this.onDestroy)).subscribe((seconds) => {
            Object.entries(seconds).forEach(([key, value]) => {
                this.secondsMessages[key] = value;
            });
            this.secondsMessages = cloneDeep(this.secondsMessages);
        });

        this.distributionSales.saleValueEvent.pipe(takeUntil(this.onDestroy)).subscribe((sales) => {
            Object.entries(sales).forEach(([key, value]) => {
                this.recommendedMessages[Number(key)] = value;
            });
            this.recommendedMessages = cloneDeep(this.recommendedMessages);
        });

        this.artsManagerService.afterAssignArt.pipe(takeUntil(this.onDestroy)).subscribe((arts) => {
            const foundIndex = this.dataSource.findIndex((element) => element.id === arts.sd_face_id);

            if (foundIndex === -1) return;

            const { original, added } = parseArtDurations(
                {
                    original: [...(this.dataSource[foundIndex].arts ?? [])],
                    added: [...arts.sd_face_art_dates],
                },
                'art',
                this.dataSource[foundIndex].face.setting.arts_minimum_duration
            );

            this.dataSource[foundIndex] = cloneDeep(set(this.dataSource[foundIndex], 'arts', [...original, ...added]));
            // Table Component do not rerender the table if the dataSource is the same
            this.dataSource = cloneDeep(this.dataSource);
        });

        this.artsManagerService.afterUnassignArt.pipe(takeUntil(this.onDestroy)).subscribe((arts) => {
            const foundIndex = this.dataSource.findIndex((element) => element.id === arts.sd_face_id);

            if (foundIndex === -1) return;

            const newArts = filter(
                this.dataSource[foundIndex].arts ?? [],
                (art) => art.date.id !== arts.sd_art_date_id
            );

            this.dataSource[foundIndex] = cloneDeep(set(this.dataSource[foundIndex], 'arts', newArts));

            // Table Component do not rerender the table if the dataSource is the same
            this.dataSource = cloneDeep(this.dataSource);
        });

        // setInterval(() => {
        //     console.log(
        //         'interval check here',
        //         this.distributionSales.isInvalid(),
        //         this.artCustomDuration.invalid,
        //         this.distributionSales.hasChanges(),
        //         this.artsManagerHasChanges(),
        //         this.artCustomDuration.hasChanges,
        //         this.formGroup.controls['sale_type'] && this.formGroup.controls['sale_type'].dirty,
        //         this.formGroup.controls['art_setup'] && this.formGroup.controls['art_setup'].dirty,
        //     );
        // }, 6000);
    }

    ngAfterViewInit(): void {
        this.artListArr.changes.pipe(takeUntil(this.onDestroy)).subscribe((artsList) => {
            const ids: number[] = artsList.map((comp: any) => comp.row().id);

            if (ids.includes(this.dataSource[0].id) && this.pageLoadResolver) {
                this.viewReady$.next();
            }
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
     * Change the label of the cpm column of the table
     * @param key : FaceSaleType - Key of the cms header table
     */
    private setCmsHeaderTable(key: FaceSaleType): void {
        const columns = cloneDeep(this.columns);
        const indexColumn = findIndex(columns, { cell: 'cpm' });

        const currentHeader = this.columns[indexColumn].header.label;
        if (key.toString() + '.per_day' === currentHeader) {
            return;
        }

        let currentColumns = cloneDeep(this.columns);

        currentColumns = cloneDeep(set(currentColumns, `${indexColumn}.header.label`, key.toString() + '.per_day'));
        currentColumns = cloneDeep(
            set(currentColumns, `${indexColumn}.header.key`, 'face.setting.' + this.visualizationDictionary[key])
        );
        currentColumns = cloneDeep(set(currentColumns, `${indexColumn}.hide.label`, key.toString() + '.per_day'));

        currentColumns = cloneDeep(
            set(currentColumns, `${indexColumn}.sortable`, key !== FaceSaleType.SCREEN_PERCENTAGE)
        );

        this.columns = cloneDeep(currentColumns);
    }

    private newRequestHaveRelevantChanges(newCampaign: Campaign): boolean {
        if (!this.campaign) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id', 'sale_type'];

        return requestKeys.some(
            (key) =>
                (this.campaign as Campaign)[key as keyof Campaign] !== (newCampaign as Campaign)[key as keyof Campaign]
        );
    }

    private updateCampaignRangeDates(start_date?: string, finish_date?: string): void {
        if (!start_date || !finish_date) return;

        const startDate = Dates.format(new Date(start_date + DateFormat.START_HOUR), DateFormat.DATE_03);
        const finishDate = Dates.format(new Date(finish_date + DateFormat.END_HOUR), DateFormat.DATE_03);
        this.formGroup.controls['range_dates'].setValue(`${startDate} - ${finishDate}`);

        this.timeInDays = Duration.convertRangeToReadableTime(start_date, finish_date, 1);
    }

    private handleFaceControllers(): void {
        // faces assigned to the campaign
        this.campaignFaceService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            if (!this.isActive) {
                this.pendingRequest['unassignFaces'] = faces;
                return;
            }

            this.handleDataControllers('unassignFaces');
        });

        // faces unassigned to the campaign
        this.campaignFaceService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['assignFaces'] = true;
                return;
            }

            this.handleDataControllers('assignFaces');
        });
    }

    private handleArtsControllers(): void {
        //arts assigned to the campaign
        this.campaignsArtsService.onCreateArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['assignArts'] = true;
                return;
            }

            this.handleDataControllers('assignArts');
        });

        // Unassign is not possible in campaigns
        this.campaignsArtsService.onDeleteArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['unassignArts'] = true;
                return;
            }

            this.handleDataControllers('unassignArts');
        });
    }

    /**
     * React to the changes of the data controllers.
     * This method is called when the user assigns or unassigns arts or faces to the campaign.
     * @param type : 'assignArts' | 'assignFaces' | 'unassignFaces'
     */
    private handleDataControllers(type: 'assignArts' | 'unassignArts' | 'assignFaces' | 'unassignFaces'): void {
        switch (type) {
            case 'assignArts':
                if (this.pendingRequest['unassignArts']) {
                    this.pendingRequest['unassignArts'] = false;
                }

                this.fetchArtDates().subscribe();
                break;
            case 'unassignArts':
                if (this.pendingRequest['assignArts']) {
                    this.pendingRequest['assignArts'] = false;
                }

                this.fetchArtDates().subscribe();
                break;
            case 'assignFaces':
                if (this.pendingRequest['unassignFaces']) {
                    this.pendingRequest['unassignFaces'].forEach((face) => {
                        this.artsManagerService.onDeleteFace(face);
                        this.distributionSales.onDeleteFace(face);
                    });
                }

                this.fetchDataSource(true, false).subscribe();
                break;
            case 'unassignFaces':
                if (this.pendingRequest['assignFaces']) {
                    this.pendingRequest['assignFaces'] = false;
                }

                if (this.pendingRequest['unassignFaces']) {
                    this.pendingRequest['unassignFaces'].forEach((face) => {
                        this.artsManagerService.onDeleteFace(face);
                        this.distributionSales.onDeleteFace(face);
                    });
                }

                this.fetchDataSource(true, false).subscribe();
                break;
        }
    }

    /**
     * Fetch the API to get the arts with dates assigned to the campaign.
     */
    private fetchArtDates(): Observable<number> {
        this.loading.table = true;

        const params = {
            fields: [],
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
            campaigns: this.campaign?.id,
        };
        return this.campaignsArtsService.getDates(params).pipe(
            switchMap((response) => {
                const [compoundArts, simpleArts] = partition(response.data, (art) =>
                    [FileTypes.sequence, FileTypes.carousel].includes(art.art.type)
                );

                return sendObservablesInSequence(
                    compoundArts.map((art) =>
                        this.artsService
                            .getGroupedArts({
                                parent_arts: [art.art.id],
                            })
                            .pipe(
                                map((arts) => {
                                    return {
                                        ...art,
                                        children: arts.data,
                                    };
                                })
                            )
                    )
                ).pipe(
                    map((arts: CampaignArtDates[]) => {
                        return [...simpleArts, ...arts];
                    })
                );
            }),
            map((response) => {
                this.arts = response;

                this.artsManagerService.init(this.arts, this.dataSource);
                this.loading.table = false;

                this.loading.submit.set(false);
                return 1;
            })
        );
    }

    /**
     * A group of functions needed to initialize the data showed in the table
     * @param loadFaces : boolean - Whether to load the faces or not
     * @param loadDistribution : boolean - Whether to load the distribution or not
     * @param fetchArts : boolean - Whether to fetch the arts or not
     */
    private fetchDataSource(loadFaces = true, loadDistribution = true, fetchArts = false): Observable<void> {
        let facesObs: Observable<CampaignFaceAndAvailability | null> = of(null);
        let distributionObs: Observable<Map<number, CampaignFaceArtDates[]> | null> = of(null);
        let artsObs: Observable<any> = of(null);

        if (loadFaces) {
            facesObs = this.getUnitsFaces();
        }

        if (loadDistribution) {
            distributionObs = this.getDistribution$();
        }

        if (fetchArts) {
            artsObs = this.fetchArtDates();
        }

        if (this.dataSource.length === 0) {
            this.loading.table = true;
        } else if (loadFaces && loadDistribution) {
            this.loading.submit.set(true);
        }

        return sendObservablesInSequence([facesObs, distributionObs, artsObs]).pipe(
            switchMap(
                ([facesResponse, distributionResponse]: [
                    CampaignFaceAndAvailability | null,
                    Map<number, CampaignFaceArtDates[]> | null,
                    number,
                ]) => {
                    if (distributionResponse) {
                        this.facesDistribution = distributionResponse;

                        if (!facesResponse) {
                            return from(this.setDataSource(this.dataSource)).pipe(
                                map(() => [facesResponse, distributionResponse])
                            );
                        }
                    }

                    if (facesResponse) {
                        this.distributionSales.unitFacesAvailability = facesResponse.unitFacesAvailable;
                        this.resultsLength = facesResponse.total;
                        return from(this.setDataSource(facesResponse.faces)).pipe(
                            map(() => [facesResponse, distributionResponse])
                        );
                    }

                    return of([facesResponse, distributionResponse]);
                }
            ),
            catchError((err) => {
                this.loading.table = false;
                throw err;
            }),
            map(() => void 0)
        );
    }

    private handleGroupingTypeChange(): void {
        this.formGroup.get('grouping_type')?.valueChanges.subscribe((value: FaceGroupingType) => {
            if (value === FaceGroupingType.FACE) {
                this.viewMode = 'list';
                return;
            }

            this.viewMode = 'grouped';
            this.groupedFaces = [];

            const params = {
                campaign: this.campaign!.id,
                grouped_by: value,
            };
            this.unitsFacesService.getGroupedFaces(params).subscribe({
                next: (response) => {
                    this.groupedFaces = response.data;
                },
            });
        });
    }

    // Procesa todas las páginas en orden
    private async processAllPagesSequentially(response: Partial<QuickArtActionsFormGroupValue>): Promise<void> {
        const totalPages = Math.ceil(this.resultsLength / this.matPaginator.pageSize);

        let facesModified = 0;
        this.syncReady();

        for (let page = 0; page < totalPages; page++) {
            this.loading.submit.set(true);
            await this.goToPage(page); // espera a que termine de cargar

            const filteredFaces = this.dataSource.filter((face) => {
                if (!response.attribute || !response.attribute_value) {
                    return true;
                }

                switch (response.attribute) {
                    case 'cities_id': {
                        return face.city && face.city.id === response.attribute_value;
                    }
                    case 'face_element_type': {
                        return face.face.type_element === response.attribute_value;
                    }
                    case 'faces_types_id': {
                        return face.face.type.id === response.attribute_value;
                    }
                    case 'measures_types_id': {
                        return face.face.measure.id === response.attribute_value;
                    }
                    case 'units_types_id': {
                        return face.unit?.type?.id === response.attribute_value;
                    }
                }
            });

            const modified = await this.handlePageAction(
                response,
                filteredFaces,
                (response.until || this.resultsLength) - facesModified
            );

            facesModified += modified;

            if (response.until && facesModified >= response.until) {
                break;
            }

            await this.sleep(500);
        }

        // Clean up
        this.stopSync();

        await firstValueFrom(this.fetchDataSource(true, true));
    }

    private syncReady(): void {
        this.syncSub = zip(this.dataLoaded$, this.viewReady$).subscribe(() => {
            this.pageLoadResolver?.();
            this.pageLoadResolver = null;
        });
    }

    private async sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    private stopSync(): void {
        this.syncSub?.unsubscribe();
        this.syncSub = null;
    }

    private async handlePageAction(
        response: Partial<QuickArtActionsFormGroupValue>,
        faces: CampaignFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        let modified = 0;

        switch (response.type) {
            case 'assign': {
                modified = await this.handleAssignAction(response, faces, remainingToModify);
                break;
            }
            case 'unassign': {
                modified = await this.handleUnassignAction(response, faces, remainingToModify);
                break;
            }
            case 'replace': {
                modified = await this.handleReplaceAction(response, faces, remainingToModify);
                break;
            }
        }

        await this.onSave(true);

        return modified;
    }

    private async handleAssignAction(
        response: Partial<QuickArtActionsFormGroupValue>,
        faces: CampaignFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        const campaignArtDates = this.arts.filter((art) => {
            const arts = isArray(response.arts) ? response.arts : [response.arts];
            return arts.includes(art.id);
        });

        if (!campaignArtDates || campaignArtDates.length === 0) {
            throw new Error('Art not found', {
                cause: {
                    artId: response.arts,
                    campaignId: this.campaign?.id,
                    arts: this.arts,
                },
            });
        }

        return new Promise<number>((resolve) => {
            let totalModified = 0;

            for (const face of faces) {
                const target = this.artListArr.find((comp) => comp.row().id === face.id);

                if (!target) {
                    console.warn('Face not found', face);
                    continue;
                }

                let adding = [];

                if (face.face.type_element === 'digital') {
                    adding = campaignArtDates.map((art) => ({
                        ...art,
                        image_url: '',
                        gif_url: '',
                        video_url: '',
                        safe_url: '',
                    }));
                } else {
                    const forStatic = campaignArtDates.find((art) => art.art.type === FileTypes.image);
                    if (!forStatic) {
                        break;
                    }
                    adding = [
                        {
                            ...forStatic,
                            image_url: '',
                            gif_url: '',
                            video_url: '',
                            safe_url: '',
                        },
                    ];
                }

                const hasBeenModified = target.onAddArts(
                    face.face.type_element === 'digital' ? adding : [adding[0]],
                    face
                );

                if (hasBeenModified) {
                    totalModified++;
                }

                if (response.sale_value && face.face.type_element === 'digital') {
                    for (const campaignArtDate of campaignArtDates) {
                        this.distributionSales.setSaleValue(
                            face.id,
                            campaignArtDate.id,
                            face.face.id,
                            Number(response.sale_value)
                        );
                    }
                }

                if (totalModified >= remainingToModify) {
                    break;
                }
            }

            resolve(totalModified);
        });
    }

    private async handleUnassignAction(
        response: Partial<QuickArtActionsFormGroupValue>,
        faces: CampaignFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        return new Promise((resolve) => {
            let total = 0;

            for (const face of faces) {
                const target = this.artListArr.find((comp) => comp.row().id === face.id);
                if (!target) continue;

                const artToRemove = (face.arts ?? []).find((art) => {
                    return art.date.id === response.arts;
                });

                if (!artToRemove) continue;

                const newArts = target.onRemoveArt(face, artToRemove);

                if (newArts.length === face.arts?.length) continue;

                total++;

                if (total >= remainingToModify) {
                    break;
                }
            }

            resolve(total);
        });
    }

    private async handleReplaceAction(
        response: Partial<QuickArtActionsFormGroupValue>,
        faces: CampaignFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        return new Promise((resolve) => {
            const campaignArtDate = this.arts.find((art) => art.id === response.certain_art);
            if (!campaignArtDate) {
                throw new Error('Art not found', {
                    cause: {
                        artId: response.arts,
                        campaignId: this.campaign?.id,
                        arts: this.arts,
                    },
                });
            }

            let total = 0;

            for (const face of faces) {
                const target = this.artListArr.find((comp) => comp.row().id === face.id);
                if (!target || !face.arts || face.arts.length === 0) continue;
                if (
                    this.artsManagerService.assignationRules(
                        face,
                        campaignArtDate.id,
                        campaignArtDate.art,
                        campaignArtDate.children
                    ) !== null &&
                    face.face.type_element === ElementTypes.static &&
                    face.arts?.length !== 1
                ) {
                    continue;
                }

                const currentArts = cloneDeep(face.arts) ?? [];

                const artToRemove = (face.arts ?? []).find((art) => {
                    return art.date.id === response.arts;
                });

                if (!artToRemove) continue;

                const newArts = target.onRemoveArt(cloneDeep(face), artToRemove);

                if (newArts.length === currentArts.length) continue;

                const hasBeenAdded = target.onAddArts(
                    [
                        {
                            ...campaignArtDate,
                            image_url: '',
                            gif_url: '',
                            video_url: '',
                        },
                    ],
                    set(cloneDeep(face), 'arts', newArts)
                );

                if (!hasBeenAdded) continue;

                total++;

                if (total >= remainingToModify) {
                    break;
                }
            }

            resolve(total);
        });
    }

    private async handleSave(incompatibilities: SDAvailabilityIncompatibilities = {}, auto = false): Promise<void> {
        const saves = this.getToSave(incompatibilities);

        return new Promise((resolve, reject) => {
            sendObservablesInSequence(saves.requests).subscribe({
                next: () => {
                    this.handleSaveResponse(saves.emitDistributionChanges, auto)
                        .then(() => {
                            resolve();
                        })
                        .catch((err) => {
                            this.loading.submit.set(false);
                            reject(err);
                        });
                },
                error: (err) => {
                    this.invianMessages.error(err.error?.message || err.message);
                    this.loading.submit.set(false);
                    reject(err);
                },
            });
        });
    }

    private getToSave(incompatibilities: SDAvailabilityIncompatibilities): {
        requests: Observable<any>[];
        emitDistributionChanges: boolean;
    } {
        const requests$: Observable<any>[] = [];

        const artsToDelete: Set<number> = new Set<number>();
        const artsRequests$ = this.artsManagerService.getArtsToAddAndDelete({
            //
            parseToAddFn: (campaignFaceId: number, campaignArtId: number) => {
                const is_digital = this.distributionSales.getFaceController(campaignFaceId) !== undefined;
                // TODO: Actualizar la obtención de la duración del arte cuando no es custom
                const customDuration = this.artCustomDuration.getValue(campaignFaceId, campaignArtId);
                let duration = 0;

                if (!customDuration) {
                    const dur = this.artsManagerService.getArtDuration(campaignFaceId, campaignArtId);

                    if (dur) {
                        duration = dur;
                    }
                } else {
                    duration = customDuration;
                }

                let artSchedule = this.artSchedulerService.getChange(campaignFaceId, campaignArtId);

                let datesWithSaleValueLowerThanDuration: string[] = [];

                if (incompatibilities[campaignFaceId]?.[campaignArtId]) {
                    datesWithSaleValueLowerThanDuration = Object.keys(
                        incompatibilities[campaignFaceId][campaignArtId]
                    ).filter(
                        (day) =>
                            incompatibilities[campaignFaceId][campaignArtId][day] < duration ||
                            incompatibilities[campaignFaceId][campaignArtId][day] === 0
                    );

                    artSchedule = removeDatesFromSchedule(
                        datesWithSaleValueLowerThanDuration,
                        {
                            start: new Date(this.campaign?.start_date + DateFormat.START_HOUR),
                            end: new Date(this.campaign?.finish_date + DateFormat.START_HOUR),
                        },
                        artSchedule
                    );
                }

                const saleValue = this.distributionSales.getArtValueInReproductions(campaignFaceId, campaignArtId);
                const reproductions = this.customReproductionsFacadeService.getChangeAndRemoveIt(
                    campaignFaceId,
                    campaignArtId,
                    mapValues(incompatibilities?.[campaignFaceId]?.[campaignArtId] ?? {}, (value, key) => {
                        return datesWithSaleValueLowerThanDuration.includes(key) ? 0 : value;
                    })
                );

                const body: Partial<CampaignFaceArtRequest> = {
                    campaigns_arts_dates_id: campaignArtId,
                    campaigns_units_faces_id: campaignFaceId,
                    sale_value: Math.trunc(saleValue || 1),
                    auto_adjust: true,
                    schedules: artSchedule?.length ? artSchedule : undefined,
                    reproductions: !is_digital ? undefined : reproductions,
                };

                if (duration) {
                    body['duration'] = duration;
                }

                return body;
            },

            //
            onAddFn: (data: CampaignFaceArtRequest[]) => {
                const filtered = data.filter((a) => a.sale_value && a.sale_value > 0);
                const grouped = groupBy(filtered, (a) => a.campaigns_units_faces_id);

                const requests = Object.values(grouped).map((arts) => {
                    this.updateCampaignFaceIdLoading(arts[0].campaigns_units_faces_id, 'pending');

                    return this.campaignsDistributionService.create(arts).pipe(
                        tap(() => {
                            this.updateCampaignFaceIdLoading(arts[0].campaigns_units_faces_id, 'ok');
                        }),
                        catchError((error: HttpErrorResponse) => {
                            this.updateCampaignFaceIdLoading(arts[0].campaigns_units_faces_id, 'error', error);
                            return throwError(() => error);
                        })
                    );
                });

                // We need to add the art to the face

                return sendObservablesInSequence(requests);
            },

            //
            onDeleteFn: (data: number, campaignFaceId: number) => {
                this.updateCampaignFaceIdLoading(campaignFaceId, 'pending');
                artsToDelete.add(data);

                // We need to remove the art from the face

                return this.campaignsDistributionService.delete(data).pipe(
                    tap(() => {
                        this.updateCampaignFaceIdLoading(campaignFaceId, 'ok');
                    }),
                    catchError((error: HttpErrorResponse) => {
                        this.updateCampaignFaceIdLoading(campaignFaceId, 'error', error);
                        return throwError(() => error);
                    })
                );
            },
        });

        requests$.push(...artsRequests$.delete);

        // Test what happend if there is already and art, and th e we try to add another one.
        Object.entries(this.distributionSales.changes()).forEach(([key, value]) => {
            if (!value || value === 0) return;
            const [campaignFaceId, campaignArtId] = key.split('|').map(Number);

            const distribution = this.getDistribution(campaignFaceId, campaignArtId);

            if (!distribution || !distribution.id) return;
            // TODO: Make a function to get the custom schedule so I can modified it by the removeDatesFromSchedule function
            const body: Partial<CampaignFaceArtDates> = {
                sale_value: Math.round(value),
            };

            const customDuration = this.artCustomDuration.getValue(campaignFaceId, campaignArtId);

            body['duration'] = customDuration;

            const updateCustomReps$ = this.customReproductionsFacadeService.getUpdateChangeAndRemoveIt(
                campaignFaceId,
                campaignArtId,
                incompatibilities?.[campaignFaceId]?.[campaignArtId] ?? {},
                Number(distribution.id)
            );

            this.updateCampaignFaceIdLoading(campaignFaceId, 'pending');

            // We need to edit the art in face
            requests$.push(
                sendObservablesInSequence(updateCustomReps$).pipe(
                    switchMap(() => {
                        return this.campaignsDistributionService.update(distribution.id, body).pipe(
                            tap(() => {
                                this.updateCampaignFaceIdLoading(campaignFaceId, 'ok');
                            }),
                            catchError((error: HttpErrorResponse) => {
                                this.updateCampaignFaceIdLoading(campaignFaceId, 'error', error);
                                return throwError(() => error);
                            })
                        );
                    })
                )
            );
        });

        requests$.push(...artsRequests$.add);

        const durationChanges = this.artCustomDuration.getChanges();

        if (durationChanges.length > 0) {
            durationChanges.forEach((value) => {
                this.updateCampaignFaceIdLoading(value.sd_face_id, 'pending');

                const faceArtId = this.facesDistribution
                    .get(value.sd_face_id)
                    ?.find((art) => art.date.id === value.sd_art_date_id)?.id;

                if (!faceArtId || faceArtId === 0 || artsToDelete.has(faceArtId)) return;

                requests$.push(
                    this.campaignsDistributionService
                        .update(faceArtId, {
                            duration: value.duration,
                        })
                        .pipe(
                            tap(() => {
                                this.updateCampaignFaceIdLoading(value.sd_face_id, 'ok');
                            }),
                            catchError((error: HttpErrorResponse) => {
                                this.updateCampaignFaceIdLoading(value.sd_face_id, 'error', error);
                                return throwError(() => error);
                            })
                        )
                );
            });
        }

        // If the user has modified the programming of the faces, then we send the changes to the API
        requests$.push(...this.getSchedulerChanges());

        // If the user has modified the custom reproductions of the faces, then we send the changes to the API
        requests$.push(...this.getReproductionsChanges());

        // Update campaign sale type
        this.campaignService.campaignValue$.pipe(take(1)).subscribe((campaign) => {
            if (!campaign) return;

            const settings: any = {};

            if (campaign.settings.art_configuration !== this.formGroup.controls['art_setup'].value) {
                settings['art_configuration'] = this.formGroup.controls['art_setup'].value;
            }

            if (campaign.settings.sale_type !== this.formGroup.controls['sale_type'].value) {
                settings['sale_type'] = this.formGroup.controls['sale_type'].value;
            }

            if (Object.keys(settings).length === 0) return;

            // We need to update the campaign settings
            requests$.push(this.campaignService.updateCampaignSettings(campaign.id, settings));
        });

        return {
            requests: requests$,
            emitDistributionChanges: artsRequests$.add.length + artsRequests$.delete.length > 0,
        };
    }

    private getDistribution(campaignFaceId: number, campaignArtId: number): CampaignFaceArtDates | undefined {
        return this.facesDistribution.get(campaignFaceId)?.find((art) => art.date.id === campaignArtId);
    }

    private updateCampaignFaceIdLoading(
        campaignFaceId: number,
        status: 'pending' | 'ok' | 'error',
        error?: HttpErrorResponse
    ): void {
        const campaignFaceIdLoading = this.loading.rows.get(campaignFaceId) ?? {
            pending: 0,
            ok: 0,
            error: [] as HttpErrorResponse[],
            errorMessage: '',
        };

        if (status === 'pending') {
            campaignFaceIdLoading.pending++;
        } else if (status === 'ok') {
            campaignFaceIdLoading.ok++;
        } else if (status === 'error' && error) {
            campaignFaceIdLoading.error.push(error);
            campaignFaceIdLoading.errorMessage = error.error?.message || error.message;
        }

        this.loading.rows.set(campaignFaceId, campaignFaceIdLoading);
    }

    private getSchedulerChanges(): Observable<any>[] {
        let type: 'dates' | 'days' = 'dates';
        const artSetup = this.formGroup.controls['art_setup'].value;

        if (artSetup === 'days' || artSetup === 'days_with_times') {
            type = 'days';
        }

        if (artSetup === 'dates' || artSetup === 'dates_with_times') {
            type = 'dates';
        }

        return this.artSchedulerService.getChanges(type);
    }

    private getReproductionsChanges(): Observable<any>[] {
        return this.artSchedulerService.getRemainingCustomReproductionsChanges();
    }

    private async handleSaveResponse(emitDistributionChanges: boolean, auto: boolean): Promise<void> {
        this.invianMessages.open({
            message: 'saved_changes.label',
            type: 'success',
        });

        this.formGroup.markAsPristine();

        if (!auto) {
            return firstValueFrom(this.fetchDataSource(true, true));
        }

        if (emitDistributionChanges) {
            this.campaignService.distributionHasChanged.next(null);
        }

        return new Promise((resolve) => resolve());
    }

    private async goToPage(page: number): Promise<void> {
        return new Promise<void>((resolve) => {
            this.pageLoadResolver = resolve;

            this.matPaginator.pageIndex = page;

            this.matPaginator.page.emit({
                pageIndex: page,
                pageSize: this.matPaginator.pageSize,
                length: this.resultsLength,
            });
        });
    }

    /**
     * Fetch the API and transforms the response to get a map wich contains a relation between the campaign_face_id with the
     * arts assigned to the campaign face.
     * @returns Observable<Map<number, CampaignFaceArtDates[]>> - Observable that stores the distribution of the faces
     */
    private getDistribution$(): Observable<Map<number, CampaignFaceArtDates[]>> {
        const params = {
            fields: [
                'id',
                'campaign.art',
                'campaign.face',
                'sale_value',
                'date',
                'art',
                'duration',
                'with_schedule',
                'with_reproductions',
            ],
            sort: { id: SortDirection.ASC },
            paginate: false,
            campaigns: this.campaign!.id,
        };
        return this.campaignsDistributionService.getAll(params).pipe(
            rxjsmap((response) => {
                const faceDistribution = new Map<number, CampaignFaceArtDates[]>();
                const campaignFaceArtsDatesGrouped = groupBy(response.data, 'campaign.face.id');

                Object.entries(campaignFaceArtsDatesGrouped).forEach(([key, value]) => {
                    // Store the distribution given by the API
                    faceDistribution.set(Number(key), value);
                });

                this.campaignsDistributionService.distribution = faceDistribution;

                return faceDistribution;
            })
        );
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): Observable<CampaignFaceAndAvailability> {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution', 'measure'],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize,
            paginate: true,
            campaigns: this.campaign!.id,
        };

        return this.campaignFaceService.getCampaignsUnitsFaces(params).pipe(
            switchMap((response) => {
                // Create the form controls to store the art minimum duration for each digital face
                const ids = response.data.map((face) => {
                    return face.face.id;
                });

                return this.availabilityService
                    .getFacesFullAvailability(ids, this.campaign!.start_date, this.campaign!.finish_date, true)
                    .pipe(
                        rxjsmap((availability) => {
                            if (!availability)
                                return {
                                    faces: response.data,
                                    unitFacesAvailable: new Map<number, any>(),
                                    total: response.meta.total,
                                };

                            const unitFacesAvailable = new Map<number, any>();

                            response.data.forEach((face) => {
                                const faceAvailabilityArr = availability.data[face.face.id] ?? [];
                                unitFacesAvailable.set(
                                    Number(face.face.id),
                                    computeFaceAvailabilityData(
                                        faceAvailabilityArr,
                                        face.face.setting!,
                                        {
                                            start: this.campaign!.start_date,
                                            end: this.campaign!.finish_date,
                                        },
                                        face.face.type_element
                                    )
                                );
                            });

                            return {
                                faces: response.data,
                                unitFacesAvailable,
                                total: response.meta.total,
                            };
                        })
                    );
            })
        );
    }

    private async setDataSource(campaignFaces: CampaignFace[] | CampaignFacesWithArts[]): Promise<void> {
        if (this.loading.submit()) {
            this.artSchedulerService.restart();
            this.artSchedulerService.clear();
            this.artsManagerService.onCancel();
            this.distributionSales.clear();
            this.artCustomDuration.clear();
            this.formGroup.markAsPristine();
        }

        this.dataSource = campaignFaces.map((campaignFace) => {
            let artsAssignedToFace = this.facesDistribution.get(campaignFace.id) ?? [];

            const modificationsOnArts = this.artsManagerService.getFaceArtsModified(campaignFace.id) ?? [];

            if (artsAssignedToFace.length === 0 && modificationsOnArts.length === 0) {
                return {
                    ...campaignFace,
                    arts: [],
                };
            }

            // Remove and add arts stored
            if (modificationsOnArts.length > 0) {
                modificationsOnArts.forEach((art) => {
                    if (isNil(art.id)) {
                        artsAssignedToFace.push(art);
                    } else {
                        artsAssignedToFace = artsAssignedToFace?.filter((a) => a.id !== art.id);
                    }
                });
            }

            artsAssignedToFace = artsAssignedToFace.map((cart) => {
                return {
                    ...cart,
                    duration: getArtDuration(cart, {
                        artKey: 'art',
                        fallbackDuration: campaignFace.face.setting.arts_minimum_duration,
                        customDurationPerArt: this.artCustomDuration.currentValues(),
                        notReadChildren: true,
                    }),
                    date: this.arts.find((art) => art.id === cart.date.id) || cart.date,
                };
            });

            return {
                id: campaignFace.id,
                face: campaignFace.face,
                city: campaignFace.city,
                unit: campaignFace.unit,
                arts: artsAssignedToFace,
                distribution: campaignFace.distribution,
            };
        });

        if (this.arts.length > 0) {
            this.artsManagerService.init(this.arts, this.dataSource);
        }

        this.fillFormGroup();

        return firstValueFrom(
            forkJoin([
                this.artSchedulerService.initSchedules(
                    this.dataSource,
                    this.campaign!.start_date,
                    this.campaign!.finish_date
                ),
                this.customReproductionsFacadeService.init(this.dataSource),
            ])
        ).then(() => {
            this.loading.table = false;
            this.loading.submit.set(false);

            if (this.columns.find((column) => column.header.key === 'tags')?.hide?.visible) {
                this.loadFaceTags();
            }

            if (this.columns.find((column) => column.header.key === 'restriction')?.hide?.visible) {
                this.getUnitRestrictions();
            }
        });
    }

    /**
     * Load face tags for the current datasource
     */
    private loadFaceTags(): void {
        if (this.dataSource.length === 0) return;

        const params: QueryParams = {
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            faces: this.dataSource.map((item) => item.face.id),
        };
        this.faceTagsService.getFaceTags(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        const faceTags = this.faceTags.get(item.face.id) || [];
                        if (faceTags.every((tag) => tag.id !== item.id)) {
                            faceTags.push(item);
                        }
                        this.faceTags.set(item.face.id, faceTags);
                    });
                }
            },
        });
    }

    private getUnitRestrictions(): void {
        if (this.dataSource.length === 0) return;

        const units = new Set<number>();

        this.dataSource.map((item) => units.add(item.unit.id));

        if (units.size === 0) return;

        const params = {
            units: Array.from(units),
            paginate: false,
        };
        this.unitsRestrictionsService.getUnitRestrictions(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        const unitRestriction = this.unitsRestrictions.get(item.unit.id) || [];

                        if (unitRestriction.every((restriction) => restriction.id !== item.id)) {
                            unitRestriction.push(item);
                        }

                        this.unitsRestrictions.set(item.unit.id, unitRestriction);
                    });
                }
            },
        });
    }

    /**
     * Fill the form group with the values of the distribution and initialize the sales controller
     */
    private fillFormGroup(): void {
        // Only used when the service has been fetched.
        this.distributionSales.fillFormGroup(this.dataSource, this.distributionSales.unitFacesAvailability, 'art');

        if (this.campaignSettings && !this.campaignSettings.editable.distribution) {
            this.distributionSales.disable();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value;
        this.matPaginator.firstPage();
        this.fetchDataSource(true, false).subscribe();
    }

    /**
     * Determines if the ArtsManagerService has changes
     * @returns boolean - True if the service ArtsManagerService has changes, false otherwise
     */
    public artsManagerHasChanges(): boolean {
        return this.artsManagerService.faceArtsModified.size > 0;
    }

    /**
     * Handle the assign all arts to all faces event
     */
    public openQuickArtActionsModal(): void {
        if (!this.campaign || this.dataSource.length === 0 || !this.campaignSettings.editable) return;

        this.matDialog
            .open<QuickArtActionsDialogComponent, QuickArtActionsData>(QuickArtActionsDialogComponent, {
                width: '100%',
                maxWidth: '900px',
                disableClose: true,
                autoFocus: false,
                data: {
                    campaign: this.campaign,
                    arts: this.arts,
                    sale_type: this.formGroup.controls['sale_type'].value,
                    face_distribution: this.facesDistribution,
                    unit_faces_availability: this.distributionSales.unitFacesAvailability,
                    size: this.resultsLength,
                },
            })
            .afterClosed()
            .subscribe((response: Partial<QuickArtActionsFormGroupValue>) => {
                if (isUndefined(response)) return;
                this.loading.submit.set(true);
                this.processAllPagesSequentially(response);
            });
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
        this.matPaginator.firstPage();
        this.fetchDataSource(true, false).subscribe();
    }

    /**
     * Get current columns of the table
     * @param value : Columns[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        if (this.columns.find((column) => column.header.key === 'tags')?.hide?.visible) {
            this.loadFaceTags();
        }

        if (this.columns.find((column) => column.header.key === 'restriction')?.hide?.visible) {
            this.getUnitRestrictions();
        }
    }

    public getArtsLength(dataSource: CampaignFacesWithArts[]): number {
        return sumBy(dataSource, (row) => row.arts?.length ?? 0);
    }

    /**
     * Get distribution data source of the page selected
     */
    public onPageChange(): void {
        this.pageSizeService.setPageSize(this.matPaginator.pageSize);

        this.fetchDataSource(true, false, false).subscribe({
            next: () => {
                this.dataLoaded$.next();
            },
            error: () => {
                this.pageLoadResolver?.();
                this.pageLoadResolver = null;
            },
        });
    }

    /**
     * Returns the form group of the face
     * @param faceId : number - Id of the face
     * @returns FormGroup | undefined - The form group of the face
     */
    public getCmsFormGroup(faceId: number): FormGroup | undefined {
        return this.distributionSales.getFaceController(faceId);
    }

    public openDialogToSeeCpmPerDay(distribution: CampaignFacesWithArts) {
        this.matDialog.open(CpmPerDayDialogComponent, {
            width: '100%',
            maxWidth: '900px',
            autoFocus: false,
            data: {
                distribution: distribution,
                requiredValue: this.distributionSales.getFaceController(distribution.id)?.controls[TOTAL_KEY].value,
                start_date: this.campaign!.start_date,
                finish_date: this.campaign!.finish_date,
                saleType: this.distributionSales.saleType,
                //TODO: Add key value duration
                customDurationPerArt: this.artCustomDuration.getFaceCurrentDurations(distribution.id),
            } as CpmPerDayDialogData,
        });
    }

    public hasChanges(): boolean {
        return (
            this.distributionSales.hasChanges() ||
            this.artsManagerHasChanges() ||
            this.artCustomDuration.hasChanges ||
            (this.formGroup.controls['sale_type'] && this.formGroup.controls['sale_type'].dirty) ||
            (this.formGroup.controls['art_setup'] && this.formGroup.controls['art_setup'].dirty) ||
            this.artSchedulerService.hasChanges()
        );
    }

    public onCancel(): void {
        if (this.formGroup.controls['grouping_type'].value === FaceGroupingType.FACE) {
            this.artsManagerService.onCancel();
            this.distributionSales.cancel();
            this.fetchDataSource(false, true).subscribe();
            this.artCustomDuration.clear();
            this.artSchedulerService.restart();
        }
    }

    public onSave(auto = false): Promise<void> {
        if (this.formGroup.controls['grouping_type'].value !== FaceGroupingType.FACE) {
            return new Promise((resolve) => resolve());
        }

        this.loading.rows.clear();
        this.loading.submit.set(true);

        // In case of static faces, we are setting sale value as 1

        // If the user has modified manually the sale value of each art, then we recuperate the changes
        // and send them to the API
        // If arts values has been modified due to an addition or removal of arts, then it will be also edited.

        let unitSchedules = new Map<number, ScheduleDay[]>([]);

        this.artSchedulerStore.unitSchedules.pipe(take(1)).subscribe((us) => {
            if (!unitSchedules) return;
            unitSchedules = new Map(us);
        });

        const incompatibilities = this.distributionSales.getAvailabilityIncompatibilities(
            new Date(this.campaign?.start_date + DateFormat.START_HOUR),
            new Date(this.campaign?.finish_date + DateFormat.END_HOUR),
            unitSchedules
        );

        if (auto) {
            return this.handleSave(incompatibilities, true);
        }

        if (isEmpty(incompatibilities)) {
            return this.handleSave();
        }

        return new Promise((resolve, reject) => {
            this.matDialog
                .open<WarningIncompatibilitiesDialogComponent, SDAvailabilityIncompatibilities, boolean>(
                    WarningIncompatibilitiesDialogComponent,
                    {
                        width: '100%',
                        maxWidth: '600px',
                        autoFocus: false,
                        data: incompatibilities,
                    }
                )
                .afterClosed()
                .subscribe({
                    next: (response) => {
                        if (response) {
                            this.handleSave(incompatibilities)
                                .then(() => {
                                    resolve();
                                })
                                .catch((err) => {
                                    this.loading.submit.set(false);
                                    reject(err);
                                });
                            return;
                        }
                        this.loading.submit.set(false);
                        resolve();
                    },
                    error: (err) => {
                        this.loading.submit.set(false);
                        reject(err);
                    },
                });
        });
    }

    public isInvalid(): boolean {
        return this.distributionSales.isInvalid() || this.artCustomDuration.invalid;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ To validate
    // -----------------------------------------------------------------------------------------------------

    private disableAddButton(row: CampaignFacesWithArts): boolean {
        if (!this.campaignSettings.editable.distribution || this.loading.submit()) return true;

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return true;
        }

        if ((this.missingArtsFromFaceMap?.get(row.id) ?? []).length === 0) {
            return true;
        }

        if (
            row.arts &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value / row.arts.length <=
                this.distributionSales.getMinValue()
        ) {
            return true;
        }

        if (
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value === 0 &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].disabled
        ) {
            return true;
        }

        if (row.face.type_element === 'digital' && !row.face.setting.arts_minimum_duration) {
            return true;
        }

        if (
            row.face.type_element === 'digital' &&
            Math.round(86400 / (row.face.setting.arts_minimum_duration * row.face.setting!.guaranteed_reproductions)) <
                1
        ) {
            return true;
        }

        return false;
    }

    /**
     * Compute the correct tooltip to be displayed on the add button
     * @param param : { editable: boolean; row: CampaignDistribution; dataSource: CampaignDistribution[]; } - Object with the row,
     * editable and dataSource
     * @returns string - The tooltip to be displayed
     */
    private getAddTooltip(row: CampaignFacesWithArts): string {
        if (!this.campaignSettings.editable.distribution) {
            return 'campaigns.is_in_progress';
        }

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return 'campaigns.is_static';
        }

        if ((this.missingArtsFromFaceMap?.get(row.id) ?? []).length === 0) {
            return 'campaigns.no_arts_to_assign';
        }

        if (
            row.arts &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value / row.arts.length <=
                this.distributionSales.getMinValue()
        ) {
            return this.translationService.instant('distribution.sale_value_is_not_enough', {
                type: this.translationService.instant(this.formGroup.controls['sale_type'].value + '.label'),
                length: this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value,
            });
        }

        if (
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value === 0 &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].disabled
        ) {
            return 'availability.no_future_availability';
        }

        if (row.face.type_element === 'digital' && !row.face.setting.arts_minimum_duration) {
            return 'arts_minimum_duration.not_defined';
        }

        if (
            row.face.type_element === 'digital' &&
            Math.round(86400 / (row.face.setting.arts_minimum_duration * row.face.setting!.guaranteed_reproductions)) <
                1
        ) {
            return 'advertisers.equal_to_zero';
        }

        return 'add';
    }

    /**
     * Get cms form controller
     * @param faceId : number - Id of the face
     * @param key : string - Key of the form controller
     * @returns : any - The form controller
     */
    private getCmsFormController(faceId: number, key: string): any {
        return this.getCmsFormGroup(faceId)?.controls[key];
    }

    private computePreviewerConfig(row: CampaignFacesWithArts): PrevizualitationConfig {
        const blueprint = cloneDeep(this.previzualitationConfig);
        if (row.face.type_element === 'static') {
            set(blueprint, 'disabled', (data: CampaignArt) => {
                return data.art.type !== 'image';
            });

            set(blueprint, 'tooltip', (data: CampaignArt) => {
                return data.art.type !== 'image' ? 'campaigns.invalid_art' : '';
            });
        }

        if (row.face.type_element === 'digital') {
            set(blueprint, 'disabled', (data: CampaignArt) => {
                return (
                    data.art.duration < (row.face.setting.arts_minimum_duration || 0) &&
                    (data.art.type === FileTypes.video ||
                        data.art.type === FileTypes.carousel ||
                        data.art.type === FileTypes.sequence)
                );
            });

            const tooltip = (data: CampaignArt) =>
                this.translationService.instant('arts_minimum_duration.is_lower', {
                    value: data.art.name,
                });

            set(blueprint, 'tooltip', (data: CampaignArt) => {
                return data.art.duration < (row.face.setting.arts_minimum_duration || 0) &&
                    (data.art.type === FileTypes.video ||
                        data.art.type === FileTypes.carousel ||
                        data.art.type === FileTypes.sequence)
                    ? tooltip(data)
                    : '';
            });
        }

        return blueprint;
    }

    private getArtMinimumDurationTooltip(row: CampaignFacesWithArts): string {
        if (!row.arts || !row.arts.length) {
            return 'arts_minimum_duration.assign_art';
        }

        if (
            row.arts.length > 0 &&
            row.arts.every(
                (art) =>
                    art.art.type === FileTypes.video ||
                    art.art.type === FileTypes.sequence ||
                    art.art.type === FileTypes.carousel
            )
        ) {
            return 'arts_minimum_duration.no_modifiable_arts';
        }
        return '';
    }
}
