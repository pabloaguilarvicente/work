/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
    AfterViewInit,
    Component,
    OnDestroy,
    OnInit,
    QueryList,
    ViewChild,
    ViewChildren,
    ViewEncapsulation,
    effect,
    signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import {
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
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
import { OpportunityArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { ArtSchedulerComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.component';
import { removeDatesFromSchedule } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { ArtSchedulerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { ArtSchedulerStore } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/store/art-scheduler-store.service';
import { CustomReproductionsFacadeService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions-facade.service';
import { ArtCustomDurationComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/art-custom-duration/art-custom-duration.component';
import { ArtCustomDurationService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import { DistributionArtsListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/arts-list/arts-list.component';
import { ArtsManagerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/arts-list/arts-manager.service';
import {
    OpportunityFaceAndAvailability,
    OpportunityFaceArtDates,
    OpportunityFaceArtRequest,
    OpportunityFacesWithArts,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import {
    QuickArtActionsDialogComponent,
    QuickArtActionsFormGroupValue,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/quick-art-actions/quick-art-actions.component';
import { OpportunityFace } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
    parseArtDurations,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { TotalInputComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/total-input/total-input.component';
import { WarningIncompatibilitiesDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/warning-incompatibilities-dialog/warning-incompatibilities-dialog.component';
import { CpmPerDayDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.component';
import { CpmPerDayDialogData } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import {
    SDAvailabilityIncompatibilities,
    SDSaleValueData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { getArtDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import {
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
    GROUPING_TYPES,
    GroupedFaces,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ART_SCHEDULER_SETUP, ArtSetup } from '@modules/admin/cms/campaigns/campaigns.models';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { filter, isArray, isEmpty, mapValues, partition } from 'lodash';
import { cloneDeep, findIndex, groupBy, isNil, isNull, isUndefined, set, sumBy } from 'lodash-es';
import {
    Observable,
    Subject,
    catchError,
    firstValueFrom,
    forkJoin,
    from,
    map,
    of,
    map as rxjsmap,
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
    selector: 'opportunities-distribution',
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
        AsyncPipe,
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        InvianHideOptionComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianPreviewArtInFaceComponent,
        InvianCallbackPipe,
        // Components
        ArtSchedulerComponent,
        ArtCustomDurationComponent,
        DistributionArtsListComponent,
        TotalInputComponent,
    ],
})
export class DistributionComponent implements OnInit, AfterViewInit, OnDestroy {
    public isColorLegendHidden = false;
    private isActive = false;
    private onDestroy = new Subject<void>();
    private pendingRequest: DistributionPendingRequest = {
        unassignFaces: null,
        assignFaces: false,
        unassignArts: false,
        assignArts: false,
    };

    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;

    /**
     * Array of arts assigned and scheduled to the opportunity.
     * Used to fullfill the list of arts to assign to the faces
     */
    protected arts: OpportunityArtDates[] = [];
    protected opportunity: Opportunity | null = null;
    protected opportunitySettings!: OpportunitySettings;

    /**
     * Map of the distribution of the faces
     * key: opportunity_face_id
     * value: OpportunityFaceArtDates[]
     */
    protected facesDistribution: Map<number, OpportunityFaceArtDates[]> = new Map<number, OpportunityFaceArtDates[]>();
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

    public artsWithDurationLowerThanMinimum: Set<string> = new Set<string>();
    public faceTags = new Map<number, FaceTag[]>();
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
    public dataSource: OpportunityFacesWithArts[] = [];
    public fileTypes: typeof FileTypes = FileTypes;

    /**
     * Indicates if the com  ponent is loading or not
     */
    public loading = {
        table: true,
        rows: new Map<number, { pending: number; ok: number; error: HttpErrorResponse[]; errorMessage: string }>(),
        submit: signal(false),
    };
    public missingArtsFromFaceMap = this.artsManagerService.missingArtsFromFaceMap;

    public previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'art_temporary.id',
            path: 'art_temporary.path',
            type: 'art_temporary.type',
            alt: (data: any) => data.art_temporary.name,
            artServiceType: 'temporary_v2',
        },
        dataSourceSearchFields: ['art_temporary.name'],
    };
    public resultsLength = 0;
    /**
     * Sort object of the table
     */
    public sort: Sort = {
        active: 'created_at',
        direction: SortDirection.DESC,
    };

    public secondsMessages: Record<string, Record<string, SDSaleValueData> | undefined> = {};
    public recommendedMessages: Record<number, Record<number, SDSaleValueData> | undefined> = {};
    private pageLoadResolver: (() => void) | null = null;
    @ViewChildren('artList') artListArr!: QueryList<DistributionArtsListComponent>;

    private dataLoaded$ = new Subject<void>();
    private viewReady$ = new Subject<void>();
    private syncSub: any;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private translationService: TranslateService,
        private invianMessages: InvianMessagesService,
        private opportunitiesService: OpportunitiesService,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunityFacesService: OpportunitiesFacesService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private unitsFacesService: UnitFacesService,
        private faceTagsService: FaceTagsService,
        public stepperService: StepperService,
        public distributionSales: SalesDistributionService,
        private availabilityService: AvailabilityService,
        private artsManagerService: ArtsManagerService,
        private artSchedulerStore: ArtSchedulerStore,
        private artSchedulerService: ArtSchedulerService,
        private customReproductionsFacadeService: CustomReproductionsFacadeService,
        private artCustomDuration: ArtCustomDurationService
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
                        .initSchedules(this.dataSource, this.opportunity!.start_date, this.opportunity!.finish_date)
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
            if (this.opportunitySettings && !this.opportunitySettings.editable.distribution) {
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
        this.opportunitiesService.setSettingsByKey('fullfilled.distribution', true);

        this.opportunitiesService.tab.pipe(takeUntil(this.onDestroy)).subscribe((tab) => {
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

        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity || !this.newRequestHaveRelevantChanges(opportunity)) return;

            this.opportunity = opportunity;
            this.updateOpportunityRangeDates(opportunity.start_date, opportunity.finish_date);

            if (!opportunity.settings) return;

            this.formGroup.controls['sale_type'].setValue(opportunity.settings.sale_type as FaceSaleType);
            this.distributionSales.saleType = opportunity.settings.sale_type as FaceSaleType;
            this.formGroup.controls['art_setup'].setValue(opportunity.settings.art_configuration as ArtSetup);
        });

        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });

        // Get faces assigned to the opportunity
        // TODO: Check if the page of the faces tab is the same of the distribution tab to avoid loading the faces again

        if (this.opportunitySettings.mode === 'create') {
            this.fetchDataSource(true, false, true).subscribe();
        } else {
            this.opportunitiesDistributionService.distribution.pipe(take(1)).subscribe((distribution) => {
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

    private newRequestHaveRelevantChanges(newOpportunity: Opportunity): boolean {
        if (isNil(this.opportunity)) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id', 'sale_type'];

        return requestKeys.some(
            (key) =>
                (this.opportunity as Opportunity)[key as keyof Opportunity] !==
                (newOpportunity as Opportunity)[key as keyof Opportunity]
        );
    }

    private updateOpportunityRangeDates(start_date?: string, finish_date?: string): void {
        if (!start_date || !finish_date) return;

        const startDate = Dates.format(new Date(start_date + DateFormat.START_HOUR), DateFormat.DATE_03);
        const finishDate = Dates.format(new Date(finish_date + DateFormat.END_HOUR), DateFormat.DATE_03);
        this.formGroup.controls['range_dates'].setValue(`${startDate} - ${finishDate}`);

        this.timeInDays = Duration.convertRangeToReadableTime(start_date, finish_date, 1);
    }

    private handleFaceControllers() {
        // faces unassigned to the opportunity
        this.opportunityFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            if (!this.isActive) {
                this.pendingRequest['unassignFaces'] = faces;
                return;
            }

            this.handleDataControllers('unassignFaces');
        });

        // faces assigned to the opportunity
        this.opportunityFacesService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['assignFaces'] = true;
                return;
            }

            this.handleDataControllers('assignFaces');
        });
    }

    private handleArtsControllers() {
        //arts assigned to the opportunity
        this.opportunityArtsService.onCreateTemporaryArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['assignArts'] = true;
                return;
            }

            this.handleDataControllers('assignArts');
        });

        //arts unassigned to the opportunity

        this.opportunityArtsService.onDeleteTemporaryArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['unassignArts'] = true;
                return;
            }

            this.handleDataControllers('unassignArts');
        });
    }

    /**
     * React to the changes of the data controllers.
     * This method is called when the user assigns or unassigns arts or faces to the opportunity.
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
     * Fetch the API to get the arts with dates assigned to the opportunity.
     */
    private fetchArtDates(): Observable<number> {
        this.loading.table = true;

        const params = {
            fields: [],
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
            opportunities: this.opportunity!.id,
        };
        return this.opportunityArtsService.getTemporaryArtDates(params).pipe(
            switchMap((response) => {
                const [compoundArts, simpleArts] = partition(response.data, (art) =>
                    [FileTypes.sequence, FileTypes.carousel].includes(art.art_temporary.type)
                );

                return sendObservablesInSequence(
                    compoundArts.map((art) =>
                        this.opportunityArtsService
                            .getTemporaryGroupedArts({
                                parent_arts: [art.art_temporary.id],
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
                    map((arts: OpportunityArtDates[]) => {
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
        let facesObs: Observable<OpportunityFaceAndAvailability | null> = of(null);
        let distributionObs: Observable<Map<number, OpportunityFaceArtDates[]> | null> = of(null);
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
                    OpportunityFaceAndAvailability | null,
                    Map<number, OpportunityFaceArtDates[]> | null,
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

    private handleGroupingTypeChange() {
        this.formGroup.get('grouping_type')?.valueChanges.subscribe((value: FaceGroupingType) => {
            if (value === FaceGroupingType.FACE) {
                this.viewMode = 'list';
                return;
            }
            this.viewMode = 'grouped';
            this.groupedFaces = [];

            const params = {
                opportunity_id: this.opportunity!.id,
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
        faces: OpportunityFacesWithArts[],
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
        faces: OpportunityFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        const opportunityArtDates = this.arts.filter((art) => {
            const arts = isArray(response.arts) ? response.arts : [response.arts];
            return arts.includes(art.id);
        });

        if (!opportunityArtDates || opportunityArtDates.length === 0) {
            throw new Error('Art not found', {
                cause: {
                    artId: response.arts,
                    opportunityId: this.opportunity?.id,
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
                    adding = opportunityArtDates.map((art) => ({
                        ...art,
                        image_url: '',
                        gif_url: '',
                        video_url: '',
                        safe_url: '',
                    }));
                } else {
                    const forStatic = opportunityArtDates.find((art) => art.art_temporary.type === FileTypes.image);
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
                    for (const opportunityArtDate of opportunityArtDates) {
                        this.distributionSales.setSaleValue(
                            face.id,
                            opportunityArtDate.id,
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
        faces: OpportunityFacesWithArts[],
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
        faces: OpportunityFacesWithArts[],
        remainingToModify: number
    ): Promise<number> {
        return new Promise((resolve) => {
            const opportunityArtDate = this.arts.find((art) => art.id === response.certain_art);
            if (!opportunityArtDate) {
                throw new Error('Art not found', {
                    cause: {
                        artId: response.arts,
                        campaignId: this.opportunity?.id,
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
                        opportunityArtDate.id,
                        opportunityArtDate.art_temporary,
                        opportunityArtDate.children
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
                            ...opportunityArtDate,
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
            parseToAddFn: (opportunityFaceId: number, opportunityArtId: number) => {
                const is_digital = this.distributionSales.getFaceController(opportunityFaceId) !== undefined;
                // TODO: Actualizar la obtención de la duración del arte cuando no es custom
                const customDuration = this.artCustomDuration.getValue(opportunityFaceId, opportunityArtId);
                let duration = 0;

                if (!customDuration) {
                    const dur = this.artsManagerService.getArtDuration(opportunityFaceId, opportunityArtId);

                    if (dur) {
                        duration = dur;
                    }
                } else {
                    duration = customDuration;
                }

                let artSchedule = this.artSchedulerService.getChange(opportunityFaceId, opportunityArtId);

                let datesWithSaleValueLowerThanDuration: string[] = [];

                if (incompatibilities[opportunityFaceId]?.[opportunityArtId]) {
                    datesWithSaleValueLowerThanDuration = Object.keys(
                        incompatibilities[opportunityFaceId][opportunityArtId]
                    ).filter(
                        (day) =>
                            incompatibilities[opportunityFaceId][opportunityArtId][day] < duration ||
                            incompatibilities[opportunityFaceId][opportunityArtId][day] === 0
                    );

                    artSchedule = removeDatesFromSchedule(
                        datesWithSaleValueLowerThanDuration,
                        {
                            start: new Date(this.opportunity?.start_date + DateFormat.START_HOUR),
                            end: new Date(this.opportunity?.finish_date + DateFormat.START_HOUR),
                        },
                        artSchedule
                    );
                }

                const saleValue = this.distributionSales.getArtValueInReproductions(
                    opportunityFaceId,
                    opportunityArtId
                );
                const reproductions = this.customReproductionsFacadeService.getChangeAndRemoveIt(
                    opportunityFaceId,
                    opportunityArtId,
                    mapValues(incompatibilities?.[opportunityFaceId]?.[opportunityArtId] ?? {}, (value, key) => {
                        return datesWithSaleValueLowerThanDuration.includes(key) ? 0 : value;
                    })
                );

                const body: Partial<OpportunityFaceArtRequest> = {
                    opportunities_arts_dates_id: opportunityArtId,
                    opportunities_units_faces_id: opportunityFaceId,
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

            onAddFn: (data: OpportunityFaceArtRequest[]) => {
                const filtered = data.filter((a) => a.sale_value && a.sale_value > 0);
                const grouped = groupBy(filtered, (a) => a.opportunities_units_faces_id);

                const requests = Object.values(grouped).map((arts) => {
                    this.updateOpportunityFaceIdLoading(arts[0].opportunities_units_faces_id, 'pending');

                    return this.opportunitiesDistributionService.create(arts).pipe(
                        tap(() => {
                            this.updateOpportunityFaceIdLoading(arts[0].opportunities_units_faces_id, 'ok');
                        }),
                        catchError((error: HttpErrorResponse) => {
                            this.updateOpportunityFaceIdLoading(arts[0].opportunities_units_faces_id, 'error', error);
                            return throwError(() => error);
                        })
                    );
                });

                // We need to add the art to the face
                return sendObservablesInSequence(requests);
            },
            onDeleteFn: (data: number, opportunityFaceId: number) => {
                this.updateOpportunityFaceIdLoading(opportunityFaceId, 'pending');
                artsToDelete.add(data);

                // We need to remove the art from the face
                return this.opportunitiesDistributionService.delete(data).pipe(
                    tap(() => {
                        this.updateOpportunityFaceIdLoading(opportunityFaceId, 'ok');
                    }),
                    catchError((error: HttpErrorResponse) => {
                        this.updateOpportunityFaceIdLoading(opportunityFaceId, 'error', error);
                        return throwError(() => error);
                    })
                );
            },
        });

        requests$.push(...artsRequests$.delete);

        // Test what happend if there is already and art, and th e we try to add another one.

        Object.entries(this.distributionSales.changes()).forEach(([key, value]) => {
            if (!value || value === 0) return;
            const [opportunityFaceId, opportunityArtId] = key.split('|').map(Number);

            const distribution = this.getDistribution(opportunityFaceId, opportunityArtId);

            if (!distribution || !distribution.id) return;
            // TODO: Make a function to get the custom schedule so I can modified it by the removeDatesFromSchedule function
            const body: Partial<OpportunityFaceArtDates> = {
                sale_value: Math.round(value),
            };

            const customDuration = this.artCustomDuration.getValue(opportunityFaceId, opportunityArtId);

            body['duration'] = customDuration;

            const updateCustomReps$ = this.customReproductionsFacadeService.getUpdateChangeAndRemoveIt(
                opportunityFaceId,
                opportunityArtId,
                incompatibilities?.[opportunityFaceId]?.[opportunityArtId] ?? {},
                Number(distribution.id)
            );

            this.updateOpportunityFaceIdLoading(opportunityFaceId, 'pending');

            // We need to edit the art in face
            requests$.push(
                sendObservablesInSequence(updateCustomReps$).pipe(
                    switchMap(() => {
                        return this.opportunitiesDistributionService.update(distribution.id, body).pipe(
                            tap(() => {
                                this.updateOpportunityFaceIdLoading(opportunityFaceId, 'ok');
                            }),
                            catchError((error: HttpErrorResponse) => {
                                this.updateOpportunityFaceIdLoading(opportunityFaceId, 'error', error);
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
                this.updateOpportunityFaceIdLoading(value.sd_face_id, 'pending');

                const faceArtId = this.facesDistribution
                    .get(value.sd_face_id)
                    ?.find((art) => art.date.id === value.sd_art_date_id)?.id;

                if (!faceArtId || faceArtId === 0 || artsToDelete.has(faceArtId)) return;

                requests$.push(
                    this.opportunitiesDistributionService
                        .update(faceArtId, {
                            duration: value.duration,
                        })
                        .pipe(
                            tap(() => {
                                this.updateOpportunityFaceIdLoading(value.sd_face_id, 'ok');
                            }),
                            catchError((error: HttpErrorResponse) => {
                                this.updateOpportunityFaceIdLoading(value.sd_face_id, 'error', error);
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

        // Update opportunity sale type
        this.opportunitiesService.opportunity.pipe(take(1)).subscribe((opportunity) => {
            if (!opportunity) return;

            const settings: any = {};

            if (opportunity.settings.art_configuration !== this.formGroup.controls['art_setup'].value) {
                settings['art_configuration'] = this.formGroup.controls['art_setup'].value;
            }

            if (opportunity.settings.sale_type !== this.formGroup.controls['sale_type'].value) {
                settings['sale_type'] = this.formGroup.controls['sale_type'].value;
            }

            if (Object.keys(settings).length === 0) return;

            // We need to update the opportunity settings
            requests$.push(this.opportunitiesService.updateSettings(opportunity.id, settings));
        });

        return {
            requests: requests$,
            emitDistributionChanges: artsRequests$.add.length + artsRequests$.delete.length > 0,
        };
    }

    private getDistribution(opportunityFaceId: number, opportunityArtId: number): OpportunityFaceArtDates | undefined {
        return this.facesDistribution.get(opportunityFaceId)?.find((art) => art.date.id === opportunityArtId);
    }

    private updateOpportunityFaceIdLoading(
        opportunityFaceId: number,
        status: 'pending' | 'ok' | 'error',
        error?: HttpErrorResponse
    ) {
        const opportunityFaceIdLoading = this.loading.rows.get(opportunityFaceId) ?? {
            pending: 0,
            ok: 0,
            error: [],
            errorMessage: '',
        };

        if (status === 'pending') {
            opportunityFaceIdLoading.pending++;
        } else if (status === 'ok') {
            opportunityFaceIdLoading.ok++;
        } else if (status === 'error' && error) {
            opportunityFaceIdLoading.error.push(error);
            opportunityFaceIdLoading.errorMessage = error.error?.message || error.message;
        }

        this.loading.rows.set(opportunityFaceId, opportunityFaceIdLoading);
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

    public getReproductionsChanges(): Observable<any>[] {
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
            this.opportunitiesDistributionService.distribution = null;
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
     * Fetch the API and transforms the response to get a map wich contains a relation between the opportunity_face_id with the
     * arts assigned to the opportunity face.
     * @returns Observable<Map<number, OpportunityFaceArtDates[]>> - Observable that stores the distribution of the faces
     */
    private getDistribution$(): Observable<Map<number, OpportunityFaceArtDates[]>> {
        const params = {
            fields: [
                'id',
                'opportunity.art',
                'opportunity.face',
                'sale_value',
                'date',
                'art_temporary',
                'duration',
                'with_schedule',
                'with_reproductions',
            ],
            sort: { id: SortDirection.ASC },
            paginate: false,
            opportunities: this.opportunity!.id,
        };
        return this.opportunitiesDistributionService.getAll(params).pipe(
            rxjsmap((response) => {
                const faceDistribution = new Map<number, OpportunityFaceArtDates[]>();
                const opportunityFaceArtsDatesGrouped = groupBy(response.data, 'opportunity.face.id');

                Object.entries(opportunityFaceArtsDatesGrouped).forEach(([key, value]) => {
                    // Store the distribution given by the API
                    faceDistribution.set(Number(key), value);
                });

                this.opportunitiesDistributionService.distribution = faceDistribution;

                return faceDistribution;
            })
        );
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): Observable<OpportunityFaceAndAvailability> {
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
            opportunities: this.opportunity!.id,
        };

        return this.opportunityFacesService.getAll(params).pipe(
            switchMap((response) => {
                // Create the form controls to store the art minimum duration for each digital face
                const ids = response.data.map((face) => {
                    return face.face.id;
                });

                return this.availabilityService
                    .getFacesFullAvailability(ids, this.opportunity!.start_date, this.opportunity!.finish_date)
                    .pipe(
                        rxjsmap((availability) => {
                            if (!availability)
                                return {
                                    faces: response.data,
                                    unitFacesAvailable: new Map<number, UnitFaceAvailability>(),
                                    total: response.meta.total,
                                };

                            const unitFacesAvailable = new Map<number, UnitFaceAvailability>();

                            response.data.forEach((face) => {
                                const faceAvailabilityArr = availability.data[face.face.id] ?? [];
                                unitFacesAvailable.set(
                                    Number(face.face.id),
                                    computeFaceAvailabilityData(
                                        faceAvailabilityArr,
                                        face.face.setting!,
                                        {
                                            start: this.opportunity!.start_date,
                                            end: this.opportunity!.finish_date,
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

    private async setDataSource(opportunityFaces: OpportunityFace[] | OpportunityFacesWithArts[]): Promise<void> {
        if (this.loading.submit()) {
            this.artSchedulerService.restart();
            this.artSchedulerService.clear();
            this.artsManagerService.onCancel();
            this.distributionSales.clear();
            this.artCustomDuration.clear();
            this.formGroup.markAsPristine();
        }

        this.dataSource = opportunityFaces.map((opportunityFace) => {
            let artsAssignedToFace = this.facesDistribution.get(opportunityFace.id) ?? [];

            const modificationsOnArts = this.artsManagerService.getFaceArtsModified(opportunityFace.id) ?? [];

            if (artsAssignedToFace.length === 0 && modificationsOnArts.length === 0) {
                return {
                    ...opportunityFace,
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
                        artKey: 'art_temporary',
                        fallbackDuration: opportunityFace.face.setting.arts_minimum_duration,
                        customDurationPerArt: this.artCustomDuration.currentValues(),
                        notReadChildren: true,
                    }),
                    date: this.arts.find((art) => art.id === cart.date.id) || cart.date,
                };
            });

            return {
                id: opportunityFace.id,
                face: opportunityFace.face,
                city: opportunityFace.city,
                unit: opportunityFace.unit,
                arts: artsAssignedToFace,
                distribution: opportunityFace.distribution,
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
                    this.opportunity!.start_date,
                    this.opportunity!.finish_date
                ),
                this.customReproductionsFacadeService.init(this.dataSource),
            ])
        ).then(() => {
            this.loading.table = false;
            this.loading.submit.set(false);

            if (this.columns.find((column) => column.header.key === 'tags')?.hide?.visible) {
                this.loadFaceTags();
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

    /**
     * Llena el FormGroup con los valores de la distribución e inicializa el controlador de ventas
     */
    private fillFormGroup(): void {
        // Se obtiene el tipo de bloqueo de caras de la oportunidad
        const faces_lock_type = this.opportunity?.type.options?.faces_lock_type ?? undefined;

        // Only used when the service has been fetched.
        this.distributionSales.fillFormGroup(
            this.dataSource,
            this.distributionSales.unitFacesAvailability,
            'art_temporary',
            faces_lock_type
        );

        if (this.opportunitySettings && !this.opportunitySettings.editable.distribution) {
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

    public artsManagerHasChanges(): boolean {
        return this.artsManagerService.faceArtsModified.size > 0;
    }

    /**
     * Handle the assign all arts to all faces event
     */
    public openQuickArtActionsModal(): void {
        if (!this.opportunity || this.dataSource.length === 0 || !this.opportunitySettings.editable) return;

        this.matDialog
            .open(QuickArtActionsDialogComponent, {
                width: '100%',
                maxWidth: '900px',
                disableClose: true,
                autoFocus: false,
                data: {
                    opportunity: this.opportunity,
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
    }

    public getArtsLength(dataSource: OpportunityFacesWithArts[]): number {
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

    public openDialogToSeeCpmPerDay(distribution: OpportunityFacesWithArts) {
        this.matDialog.open(CpmPerDayDialogComponent, {
            width: '100%',
            maxWidth: '900px',
            autoFocus: false,
            data: {
                distribution: distribution,
                requiredValue: this.distributionSales.getFaceController(distribution.id)?.controls[TOTAL_KEY].value,
                start_date: this.opportunity!.start_date,
                finish_date: this.opportunity!.finish_date,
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

        // Se obtiene el tipo de bloqueo de caras de la oportunidad
        const faces_lock_type = this.opportunity?.type.options?.faces_lock_type ?? undefined;

        const incompatibilities = this.distributionSales.getAvailabilityIncompatibilities(
            new Date(this.opportunity?.start_date + DateFormat.START_HOUR),
            new Date(this.opportunity?.finish_date + DateFormat.END_HOUR),
            unitSchedules,
            faces_lock_type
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
                                .then(() => resolve())
                                .catch((err) => {
                                    this.loading.submit.set(false);
                                    reject(err);
                                });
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

    private disableAddButton(row: OpportunityFacesWithArts): boolean {
        if (!this.opportunitySettings.editable.distribution || this.loading.submit()) return true;

        if (['approved', 'rejected', 'expired'].includes(this.opportunity?.status ?? '')) return true;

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

        if (!this.opportunitySettings.editable.distribution) {
            return true;
        }

        return false;
    }

    /**
     * Compute the correct tooltip to be displayed on the add button
     * @param param : { editable: boolean; row: OpportunityDistribution; dataSource: OpportunityDistribution[]; } - Object with the row,
     * editable and dataSource
     * @returns string - The tooltip to be displayed
     */
    private getAddTooltip(row: OpportunityFacesWithArts): string {
        if (['approved', 'rejected', 'expired'].includes(this.opportunity?.status ?? '')) {
            switch (this.opportunity?.status) {
                case 'approved':
                    return 'opportunity.approved';
                case 'rejected':
                    return 'opportunity.rejected';
                case 'expired':
                    return 'opportunity.expired';
            }
        }

        if ((this.missingArtsFromFaceMap?.get(row.id) ?? []).length === 0) {
            return 'campaigns.no_arts_to_assign';
        }

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return 'campaigns.is_static';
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

        if (!this.opportunitySettings.editable.distribution) {
            return 'opportunity.not_creator';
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

    private computePreviewerConfig(row: OpportunityFacesWithArts): PrevizualitationConfig {
        const blueprint = cloneDeep(this.previzualitationConfig);
        if (row.face.type_element === 'static') {
            set(blueprint, 'disabled', (data: OpportunityArtDates) => {
                return data.art_temporary.type !== 'image';
            });

            set(blueprint, 'tooltip', (data: OpportunityArtDates) => {
                return data.art_temporary.type !== 'image' ? 'campaigns.invalid_art' : '';
            });
        }

        if (row.face.type_element === 'digital') {
            set(blueprint, 'disabled', (data: OpportunityArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art_temporary.type) ||
                    childrenAreInmutable(data.children);
                return checkDuration && data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0);
            });

            const tooltip = (data: OpportunityArtDates) =>
                this.translationService.instant('arts_minimum_duration.is_lower', {
                    value: data.art_temporary.name,
                });

            set(blueprint, 'tooltip', (data: OpportunityArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art_temporary.type) ||
                    childrenAreInmutable(data.children);
                return checkDuration && data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0)
                    ? tooltip(data)
                    : '';
            });
        }

        return blueprint;
    }

    private getArtMinimumDurationTooltip(row: OpportunityFacesWithArts): string {
        if (!row.arts || !row.arts.length) {
            return 'arts_minimum_duration.assign_art';
        }

        if (
            row.arts.length > 0 &&
            row.arts.every(
                (art) =>
                    art.art_temporary.type === FileTypes.video ||
                    art.art_temporary.type === FileTypes.sequence ||
                    art.art_temporary.type === FileTypes.carousel
            )
        ) {
            return 'arts_minimum_duration.no_modifiable_arts';
        }
        return '';
    }

    private getTotalValue(row: OpportunityFacesWithArts): number {
        return this.distributionSales.getTotalValue(row.face, row.id, row.arts);
    }

    private getArtDuration(art: OpportunityFaceArtDates): string {
        if (art.art_temporary.type === 'image' || art.art_temporary.type === 'html') {
            return (art.duration ?? art.art_temporary.duration) + ' s';
        }

        return art.art_temporary.duration + ' s';
    }
}
