/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import {
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianSelectorWithPreviewComponent } from '@invian/components/selector-with-preview/selector-with-preview.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { parseArtDurations } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { CpmPerDayDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.component';
import { CpmPerDayDialogData } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import {
    SDError,
    SDSaleValueData,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import {
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
    GROUPING_TYPES,
    GroupedFaces,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import {
    OpportunityArt,
    OpportunityArtDates,
} from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { ArtsManagerService } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/arts-manager.service';
import {
    ArtDatesSelector,
    OpportunityFaceArtDates,
    OpportunityFaceArtRequest,
    OpportunityFacesWithArts,
} from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import {
    QuickArtActionsComponent,
    QuickArtActionsData,
} from '@modules/nucleooh/opportunities/opportunities-elements/distribution/quick-art-actions/quick-art-actions.component';
import { NucAvailabilityService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/nuc-availability.service';
import { OpportunityFace } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { cloneFormGroup } from '@shared/functions/form-utils';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { Dictionary, isArray, isNil, partition } from 'lodash';
import { cloneDeep, filter, findIndex, groupBy, isNull, isUndefined, set, sumBy } from 'lodash-es';
import { Observable, Subject, debounceTime, forkJoin, map, of, map as rxjsmap, switchMap, take, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-distribution',
    templateUrl: './distribution.component.html',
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
        NgStyle,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatPaginatorModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatChipsModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianDurationPipe,
        InvianSelectorWithPreviewComponent,
        InvianFileDecorationPipe,
        InvianNumbersPipe,
        InvianCallbackPipe,
        InvianPreviewArtInFaceComponent,
        InvianTableComponent,
        InvianFilterSimpleMenusComponent,
        InvianSearchOptionComponent,
    ],
})
export class DistributionComponent implements OnInit, OnDestroy {
    public isColorLegendHidden = false;
    private isActive = false;
    private onDestroy = new Subject<void>();
    private pendingRequest: Record<string, boolean> = {
        unassignFaces: false,
        assignFaces: false,
        assignArts: false,
        unassignArts: false,
    };

    /**
     * Array of arts assigned and scheduled to the opportunity.
     * Used to fullfill the list of arts to assign to the faces
     */
    protected arts: OpportunityArtDates[] = [];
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
    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;

    protected groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };
    protected opportunity: Opportunity | null = null;
    protected opportunitySettings!: OpportunitySettings;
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

    public artMinimumDurationFG: FormGroup<Record<string, FormControl<number>>> = new FormGroup<
        Record<string, FormControl<number>>
    >({});
    public artsWithDurationLowerThanMinimum: Set<string> = new Set<string>();
    clientsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };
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
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: true,
            hide: { label: 'media_owner.label', visible: true },
        },
        {
            header: { key: 'arts', label: 'art.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art_minimum_duration', label: 'arts_minimum_duration.label' },
            cell: 'art_minimum_duration',
            type: 'template',
            sortable: false,
            hide: { label: 'art_minimum_duration.label', visible: false },
        },
        {
            header: { key: 'cpm', label: 'reproductions.label' },
            cell: 'cpm',
            type: 'template',
            sortable: false,
            hide: { label: 'CPM', visible: true },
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
    public loading = false;
    public missingArtsFromFaceMap = this.artsManagerService.missingArtsFromFaceMap;
    public previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'art_temporary.id',
            path: 'art_temporary.path',
            type: 'art_temporary.type',
            alt: (data: any) => data.art_temporary.name,
            artServiceType: 'nucleooh_temporary_v2',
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

    constructor(
        private opportunityService: OpportunitiesService,
        private opportunityFacesService: OpportunitiesFacesService,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        public pageSizeService: PageSizeService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        public stepperService: StepperService,
        public distributionSales: SalesDistributionService,
        private availabilityService: NucAvailabilityService,
        private translationService: TranslateService,
        private artsManagerService: ArtsManagerService,
        private clientService: ClientsService
    ) {
        this.formGroup = new FormGroup({
            range_dates: new FormControl(''),
            grouping_type: new FormControl('faces'),
            sale_type: new FormControl<FaceSaleType>(FaceSaleType.REPRODUCTION),
            art_setup: new FormControl<'automatic' | 'manual'>('automatic'),
            object_fit: new FormControl('contain'),
            client: new FormControl<number | null>(null),
        });

        this.artMinimumDurationFG.valueChanges.subscribe((value) => {
            this.distributionSales.customDurationPerFace = value;
        });

        this.formGroup.controls['range_dates'].disable();

        this.formGroup.controls['art_setup'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            const columnIndex = this.columns.findIndex((column) => column.cell === 'art_minimum_duration');
            if (columnIndex === -1) return;

            setTimeout(() => {
                this.columns = cloneDeep(set(this.columns, `${columnIndex}.hide.visible`, value === 'manual'));
            });
        });

        this.formGroup.controls['sale_type'].valueChanges.subscribe((value) => {
            this.setCmsHeaderTable(value);
            this.distributionSales.setSaleType(value, this.dataSource);
            if (this.opportunitySettings && !this.opportunitySettings.editable.distribution) {
                this.distributionSales.disable();
            }
        });

        this.artsManagerService.onMapChanges.pipe(takeUntil(this.onDestroy)).subscribe((missingArtsFromFaceMap) => {
            if (!missingArtsFromFaceMap) return;

            this.missingArtsFromFaceMap = missingArtsFromFaceMap;
        });
    }

    ngOnInit(): void {
        this.opportunityService.setSettingsByKey('fullfilled.distribution', true);

        this.opportunityService.tab.pipe(takeUntil(this.onDestroy)).subscribe((tab) => {
            this.isActive = tab === 'distribution';

            if (this.isActive) {
                for (const key in this.pendingRequest) {
                    if (this.pendingRequest[key]) {
                        this.pendingRequest[key] = false;
                        this.handleDataControllers(key as 'assignFaces' | 'assignArts' | 'unassignFaces');
                    }
                }
            }
        });

        this.opportunityService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity || !this.newRequestHaveRelevantChanges(opportunity)) return;
            this.opportunity = opportunity;
            this.updateOpportunityRangeDates(opportunity.start_date, opportunity.finish_date);

            this.formGroup.controls['sale_type'].setValue(opportunity.sale_type as FaceSaleType);
        });

        this.opportunityService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });

        if (this.opportunitySettings.mode === 'create') {
            const dataSource = this.clientService
                .getNucleoohClients()
                .opportunities.filter((client) => this.opportunityService.getMediaOwnerIds().includes(client.id));
            set(this.clientsFilter, 'dataSource', dataSource);

            //this.formGroup.controls['client'].setValue(dataSource[0].id);
        }

        // Get faces assigned to the opportunity
        // TODO: Check if the page of the faces tab is the same of the distribution tab to avoid loading the faces again

        if (this.opportunitySettings.mode === 'create') {
            this.fetchDataSource(true, false, true);
        } else {
            this.opportunitiesDistributionService.distribution.pipe(take(1)).subscribe((distribution) => {
                if (isNull(distribution)) {
                    this.fetchDataSource(true, true, true);
                    return;
                }

                this.facesDistribution = distribution;
                this.fetchDataSource(true, false, true);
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
    }

    public computePreviewerConfig(row: OpportunityFacesWithArts): PrevizualitationConfig {
        const blueprint = cloneDeep(this.previzualitationConfig);
        if (row.face.type_element === 'static') {
            set(blueprint, 'disabled', (data: OpportunityArt) => {
                return data.art_temporary.type !== 'image';
            });

            set(blueprint, 'tooltip', (data: OpportunityArt) => {
                return data.art_temporary.type !== 'image' ? 'campaigns.invalid_art' : '';
            });
        }

        if (row.face.type_element === 'digital') {
            set(blueprint, 'disabled', (data: OpportunityArt) => {
                return (
                    data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0) &&
                    (data.art_temporary.type === FileTypes.video ||
                        data.art_temporary.type === FileTypes.carousel ||
                        data.art_temporary.type === FileTypes.sequence)
                );
            });

            const tooltip = (data: OpportunityArt) =>
                this.translationService.instant('arts_minimum_duration.is_lower', {
                    value: data.art_temporary.name,
                });

            set(blueprint, 'tooltip', (data: OpportunityArt) => {
                return data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0) &&
                    (data.art_temporary.type === FileTypes.video ||
                        data.art_temporary.type === FileTypes.carousel ||
                        data.art_temporary.type === FileTypes.sequence)
                    ? tooltip(data)
                    : '';
            });
        }

        return blueprint;
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    private toggleCustomDurationInputController(key: string, value: OpportunityFaceArtDates[]) {
        if (!this.artMinimumDurationFG.get(key + '')) return;

        if (
            value.length === 0 ||
            !this.opportunitySettings.editable.distribution ||
            (value.length > 0 &&
                value.every(
                    (art) =>
                        art.art_temporary.type === FileTypes.video ||
                        art.art_temporary.type === FileTypes.sequence ||
                        art.art_temporary.type === FileTypes.carousel
                ))
        ) {
            this.artMinimumDurationFG.controls[key]?.disable();
            return;
        }

        if (this.artMinimumDurationFG.controls[key]?.enabled) return;

        this.artMinimumDurationFG.controls[key]?.enable();

        this.artMinimumDurationFG
            .get(key + '')
            ?.valueChanges.pipe(takeUntil(this.onDestroy), debounceTime(200))
            .subscribe((change) => {
                const faceIndex = this.dataSource.findIndex((face) => face.id === Number(key));

                if (value.every((art) => art.duration === change || art.duration === null)) return;

                this.distributionSales.onUpdateArtsDuration(Number(key), this.dataSource[faceIndex], value, change);
            });
    }

    public artsManagerHasChanges(): boolean {
        return Object.keys(this.artsManagerService.faceArtsModified).length > 0;
    }

    public disableAddButton(row: OpportunityFacesWithArts): boolean {
        if (this.loading) return true;

        if (['approved', 'rejected', 'expired'].includes(this.opportunity?.status ?? '')) return true;

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return true;
        }

        if ((this.missingArtsFromFaceMap?.get(row.id) ?? []).length === 0) {
            return true;
        }

        if (row.arts && row.arts.length > this.distributionSales.getFaceController(row.id)?.controls['total'].value) {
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
     * @param param : { editable: boolean; row: OpportunityDistribution; dataSource: OpportunityDistribution[]; } - Object with the row,
     * editable and dataSource
     * @returns string - The tooltip to be displayed
     */
    public getAddTooltip(row: OpportunityFacesWithArts): string {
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

        if (row.arts && row.arts.length >= this.distributionSales.getFaceController(row.id)?.controls['total'].value) {
            return this.translationService.instant('distribution.sale_value_is_not_enough', {
                type: this.translationService.instant(this.formGroup.controls['sale_type'].value + '.label'),
                length: this.distributionSales.getFaceController(row.id)?.controls['total'].value,
            });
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

    public getArtsLength(dataSource: OpportunityFacesWithArts[]): number {
        return sumBy(dataSource, (row) => row.arts?.length ?? 0);
    }

    /**
     * Get cms form controller
     * @param faceId : number - Id of the face
     * @param key : string - Key of the form controller
     * @returns : any - The form controller
     */
    public getCmsFormController(faceId: number, key: string): any {
        return this.getCmsFormGroup(faceId)?.controls[key];
    }

    /**
     * Returns the form group of the face
     * @param faceId : number - Id of the face
     * @returns FormGroup | undefined - The form group of the face
     */
    public getCmsFormGroup(faceId: number): FormGroup | undefined {
        return this.distributionSales.getFaceController(faceId);
    }

    /**
     * Extracted from sales-distribution.service. It's only to be used as a message when input launch a required validation
     */
    public getDefaultValue(
        availability: Map<number, UnitFaceAvailability>,
        face: IFace,
        saleType: FaceSaleType
    ): string {
        const totalSeconds = Math.max(...availability.get(face.id)!.availability.map((a) => a.total_seconds));

        const duration = face.setting.arts_minimum_duration;

        switch (saleType) {
            // 24 hours * guaranteed reproductions per hour * (harmonic average of the arts duration /  minimum art duration ) * minimum art duration
            case FaceSaleType.REPRODUCTION: {
                return Math.trunc(
                    face.setting.guaranteed_reproductions * (face.setting.arts_minimum_duration / duration)
                ).toString();
            }

            // Reproductions per hour * hours * duration * impacts per day * (1 / totalSeconds)
            case FaceSaleType.IMPRESSION: {
                const defaultReps = Math.trunc(
                    face.setting.guaranteed_reproductions * (face.setting.arts_minimum_duration / duration)
                );

                return Math.round(
                    defaultReps * duration * face.setting.impacts_per_day * (1 / totalSeconds)
                ).toString();
            }

            // 100 * default reproductions / 86400
            case FaceSaleType.SCREEN_PERCENTAGE: {
                const defaultReps = Math.trunc(
                    face.setting.guaranteed_reproductions * (face.setting.arts_minimum_duration / duration)
                );
                return ((defaultReps * 100 * face.setting.arts_minimum_duration) / totalSeconds).toFixed(2);
            }

            default:
                return '0';
        }
    }

    public getSearch(value: string | null): void {
        this.search = value;
        this.matPaginator.firstPage();
        this.fetchDataSource(true, false);
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
        this.matPaginator.firstPage();
        this.fetchDataSource(true, false);
    }

    public getTotalValue(row: OpportunityFacesWithArts): number {
        return this.distributionSales.getTotalValue(row.face, row.id, row.arts);
    }

    public hasChanges(): boolean {
        return this.distributionSales.hasChanges() || this.artsManagerHasChanges();
    }

    public isInvalid(): boolean {
        return this.distributionSales.isInvalid();
    }

    /**
     * Assign the selected arts to the selected face
     * @param event : ArtDatesSelector[] - Array of arts selected
     * @param distributionId : number - Id of the data source
     */
    public onAddArts(event: ArtDatesSelector[], row: OpportunityFacesWithArts): void {
        let selectedArts = isArray(event) ? event : [event];

        selectedArts = selectedArts.filter((art) => {
            if (
                row.face.type_element === 'digital' &&
                art.art_temporary.duration < row.face.setting.arts_minimum_duration
            ) {
                if (art.art_temporary.type === FileTypes.image || art.art_temporary.type === FileTypes.html) {
                    return true;
                }

                this.invianMessages.error(
                    this.translationService.instant('arts_minimum_duration.is_lower', {
                        value: art.art_temporary.name,
                    })
                );
                return false;
            }

            if (row.face.type_element === 'static' && art.art_temporary.type !== FileTypes.image) {
                this.invianMessages.error('campaigns.invalid_art');
                return false;
            }

            return true;
        });

        const newArts: OpportunityFaceArtDates[] = selectedArts.map((artDate) => {
            return this.artDatesSelector2OpportunityFaceArtDates(artDate, row);
        });

        // Parse art durations to ensure correct duration values for all art types
        const { original, added } = parseArtDurations(
            {
                original: [...(row.arts ?? [])],
                added: newArts,
            },
            'art_temporary',
            row.face.setting.arts_minimum_duration
        );

        const artsAssignedToFace = [...original, ...added] as OpportunityFaceArtDates[];

        // Ask for Victor
        if (
            artsAssignedToFace &&
            artsAssignedToFace.length > 0 &&
            artsAssignedToFace.every((art) => {
                const { type } = art.art_temporary;
                return type === FileTypes.video || type === FileTypes.carousel || type === FileTypes.sequence;
            })
        ) {
            this.artMinimumDurationFG.controls[row.id + '']?.setValue(
                Math.max(...artsAssignedToFace.map((art) => art.art_temporary.duration))
            );
        }

        try {
            if (row.face.type_element !== 'static') {
                this.distributionSales.replaceFaceController(row, artsAssignedToFace);
            }

            this.artsManagerService.saveFaceArtsModified(row.id, added as OpportunityFaceArtDates[]);

            this.dataSource = this.dataSource.map((item) => {
                if (item.id === row.id) {
                    return {
                        ...item,
                        arts: artsAssignedToFace,
                    };
                }
                return item;
            });

            this.artsManagerService.onAssignArtToFace(
                row.id,
                (added as OpportunityFaceArtDates[]).map((art) => art.date.id)
            );

            this.toggleCustomDurationInputController(row.id + '', artsAssignedToFace);
        } catch (e: unknown) {
            if (e instanceof SDError) {
                this.invianMessages.error(
                    this.translationService.instant('distribution.sale_value_is_not_enough', {
                        type: e.data.type,
                        length: e.data.length,
                    })
                );
            }
        }
    }

    public onCancel(): void {
        if (this.formGroup.controls['grouping_type'].value === FaceGroupingType.FACE) {
            this.artsManagerService.onCancel();
            this.distributionSales.cancel();
            this.fetchDataSource(false, true);

            this.artMinimumDurationFG.markAsPristine();
        }
    }

    /**
     * Handle the assign all arts to all faces event
     */
    public onDistributionCriteriaSelected(): void {
        if (!this.opportunity || this.dataSource.length === 0 || !this.opportunitySettings.editable) return;
        // Face distribution is map of just the one client
        const clientId: number | null = this.formGroup.controls['client'].value;
        const opportunities = clientId
            ? this.opportunityService.mediaOwnerRequestRlValue[clientId]
            : this.opportunityService.getOpportunityIds();
        this.matDialog
            .open(QuickArtActionsComponent, {
                width: '100%',
                maxWidth: '900px',
                data: {
                    opportunityIds: opportunities,
                    arts: this.arts,
                    sale_type: this.formGroup.controls['sale_type'].value,
                    face_distribution: this.facesDistribution,

                    unit_faces_availability: this.distributionSales.unitFacesAvailability,
                    size: this.resultsLength,
                    clientIds: this.formGroup.controls['client'].value ?? this.opportunityService.getMediaOwnerIds(),
                } as QuickArtActionsData,
                disableClose: true,
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((response) => {
                if (isUndefined(response)) return;

                this.invianMessages.success(response);

                this.fetchDataSource(false, true);
            });
    }

    public onMediaOwnerChange(): void {
        this.fetchDataSource(true, false, true);
    }

    /**
     * Get distribution data source of the page selected
     */
    public onPageChange(): void {
        this.fetchDataSource(true, false, false);
    }

    /**
     * Remove art from the face and add it to the missingArtsFromFaces map
     * @param opportunityFace : OpportunityDistribution - The distribution to be expanded
     * @param opportunityFaceArtDate : OpportunityFaceArtDate - The art to be removed from the face
     */
    public onRemoveArt(opportunityFace: OpportunityFacesWithArts, opportunityFaceArtDate: OpportunityFaceArtDates) {
        if (!this.opportunity || !this.opportunitySettings.editable) return;

        const newArts = filter(opportunityFace.arts ?? [], (art) => art.date.id !== opportunityFaceArtDate.date.id);

        this.artsManagerService.onUnassignArtFromFace(
            opportunityFace.id,
            this.opportunityFaceArtDate2OpportunityArtDates(opportunityFaceArtDate)
        );

        this.dataSource = this.dataSource.map((item) => {
            if (item.id === opportunityFace.id) {
                return {
                    ...item,
                    arts: newArts,
                };
            }
            return item;
        });

        const index = findIndex(this.dataSource, { id: opportunityFace.id });

        if (index !== -1) {
            set(this.dataSource, index, {
                ...this.dataSource[index],
                arts: newArts,
            });
        }

        this.toggleCustomDurationInputController(opportunityFace.id + '', newArts);

        this.artsManagerService.saveFaceArtsModified(opportunityFace.id, [opportunityFaceArtDate]);
        if (this.artMinimumDurationFG.controls[opportunityFace.id + '']?.enabled && newArts.length === 0) {
            this.artMinimumDurationFG.controls[opportunityFace.id + ''].disable();
        }
        if (opportunityFace.face.type_element === 'static') return;

        this.distributionSales.replaceFaceController(opportunityFace, newArts);
    }

    public onSave(): void {
        if (this.formGroup.controls['grouping_type'].value !== FaceGroupingType.FACE) {
            return;
        }

        const artsRequests$: Observable<any>[] = this.artsManagerService.getArtsToAddAndDelete({
            parseToAddFn: (opportunityFaceId: number, opportunityArtId: number) => {
                const newArt = this.artsManagerService.getArtFromFace(opportunityFaceId, opportunityArtId);

                const body: Partial<OpportunityFaceArtRequest> = {
                    opportunities_arts_dates_id: opportunityArtId,
                    opportunities_units_faces_id: opportunityFaceId,
                    sale_value: Math.trunc(
                        this.distributionSales.getArtValueInReproductions(opportunityFaceId, opportunityArtId) || 1
                    ),
                    auto_adjust: true,
                };

                if (
                    this.artMinimumDurationFG.get(opportunityFaceId + '') &&
                    (newArt?.art_temporary.type === FileTypes.image || newArt?.art_temporary.type === FileTypes.html)
                ) {
                    body['duration'] = Number(this.artMinimumDurationFG.get(opportunityFaceId + '')?.value);
                }

                return body;
            },
            onAddFn: (data: OpportunityFaceArtRequest[]) => {
                return this.opportunitiesDistributionService.create(data);
            },
            onDeleteFn: (data: number) => {
                return this.opportunitiesDistributionService.delete(data);
            },
        });

        // If the user has modified manually the sale value of each art, then we recuperate the changes
        // and send them to the API

        const requests$: Observable<any>[] = [];

        Object.entries(this.distributionSales.changes()).forEach(([key, value]) => {
            const [opportunityFaceId, opportunityArtId] = key.split('|').map(Number);

            const distribution = this.getDistribution(opportunityFaceId, opportunityArtId);

            if (!distribution || !distribution.id) return;

            const body: Partial<OpportunityFaceArtDates> = {
                sale_value: Math.round(value),
            };

            if (
                this.artMinimumDurationFG.get(opportunityFaceId + '') &&
                distribution.duration !== Number(this.artMinimumDurationFG.get(opportunityFaceId + '')?.value) &&
                (distribution?.art_temporary.type === FileTypes.image ||
                    distribution?.art_temporary.type === FileTypes.html)
            ) {
                body['duration'] = Number(this.artMinimumDurationFG.get(opportunityFaceId + '')?.value);
                this.artMinimumDurationFG.get(opportunityFaceId + '')?.markAsPristine();
            }

            requests$.push(this.opportunitiesDistributionService.update(distribution.id, body));
        });

        if (this.artMinimumDurationFG.dirty) {
            for (const key in this.artMinimumDurationFG.controls) {
                if (this.artMinimumDurationFG.controls[key].dirty) {
                    const arts = this.facesDistribution.get(Number(key));

                    arts?.forEach((art) => {
                        if (!art.id || (art.art_temporary.type !== 'image' && art.art_temporary.type !== 'html'))
                            return;
                        requests$.push(
                            this.opportunitiesDistributionService.update(art.id, {
                                duration: Number(this.artMinimumDurationFG.controls[key].value),
                            })
                        );
                    });
                }
            }
        }

        requests$.push(...artsRequests$);

        // Update opportunity sale type
        //TODO: Activate when backend support diferent sale types
        // this.opportunityService.opportunity.pipe(take(1)).subscribe((opportunity) => {
        //     if (!opportunity) return;

        //     if (opportunity.sale_type === this.distributionSales.saleType) {
        //         return;
        //     }

        //     requests$.push(
        //         this.opportunityService.update(opportunity.id, {
        //             sale_type: this.distributionSales.saleType,
        //         })
        //     );
        // });

        this.loading = true;
        sendObservablesInSequence(requests$).subscribe({
            next: () => {
                this.artsManagerService.onCancel();
                this.distributionSales.clear();
                this.loading = false;

                this.artMinimumDurationFG.markAsPristine({
                    emitEvent: false,
                });

                this.fetchDataSource(true, true);
            },
        });
    }

    public openDialogToSeeCpmPerDay(distribution: OpportunityFacesWithArts) {
        this.matDialog.open(CpmPerDayDialogComponent, {
            data: {
                distribution,
                requiredValue: this.distributionSales.getFaceController(distribution.id)?.controls['total'].value,
                start_date: this.opportunity!.start_date,
                finish_date: this.opportunity!.finish_date,
                saleType: this.distributionSales.saleType,
                customDuration: 10,
            } as CpmPerDayDialogData,
            width: '100%',
            maxWidth: '900px',
            autoFocus: false,
        });
    }

    public getArtDuration(art: OpportunityFaceArtDates): string {
        if (art.art_temporary.type === 'image' || art.art_temporary.type === 'html') {
            return (art.duration ?? art.art_temporary.duration) + ' s';
        }

        return art.art_temporary.duration + ' s';
    }

    private artDatesSelector2OpportunityFaceArtDates(
        artDateSelector: ArtDatesSelector,
        row: OpportunityFacesWithArts
    ): OpportunityFaceArtDates {
        // Check if the art is already in the distribution. This means that the art is already assigned to the face and it was
        // removed only in the frontend
        const artInCurrentDistribution = this.facesDistribution
            .get(row.id)
            ?.find((art) => art.date.id === artDateSelector.id);

        return {
            art_temporary: {
                ...artDateSelector.art_temporary,
                duration: Number(artDateSelector.art_temporary.duration),
            },
            date: artDateSelector,
            opportunity: {
                art: {
                    id: artDateSelector.art_temporary.opportunities_arts_id,
                    type: artDateSelector.art_temporary.type === 'image' ? 'mixed' : 'digital',
                },
                face: {
                    id: row.id,
                    is_digital: row.face.type_element === 'digital',
                },
            },
            sale_value:
                row.face.type_element === 'digital'
                    ? this.distributionSales.getArtValueInReproductions(row.id, artDateSelector.id)
                    : 1,
            id: artInCurrentDistribution?.id ?? undefined,
            duration:
                artDateSelector?.art_temporary.type === FileTypes.image ||
                artDateSelector?.art_temporary.type === FileTypes.html
                    ? Number(this.artMinimumDurationFG.get(row.id + '')?.value ?? 0)
                    : null,
        } as unknown as OpportunityFaceArtDates;
    }

    /**
     * Fetch the API to get the arts with dates assigned to the opportunity.
     */
    private fetchArtDates() {
        this.loading = true;

        this.opportunityArtsService
            .getTemporaryArtDates({
                fields: [],
                sort: { [this.sort.active]: this.sort.direction },
                paginate: false,
                opportunities: this.opportunityService.getOpportunityIds(),
            })
            .pipe(
                switchMap((response) => {
                    const [compoundArts, simpleArts] = partition(response.data, (art) =>
                        [FileTypes.sequence, FileTypes.carousel].includes(art.art_temporary.type)
                    );

                    return sendObservablesInSequence(
                        compoundArts.map((art) =>
                            this.opportunityArtsService
                                .getTemporaryGroupedArts({
                                    parent_arts_temporary: [art.art_temporary.id],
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
                })
            )
            .subscribe({
                next: (arts: OpportunityArtDates[]) => {
                    this.arts = arts;
                    this.artsManagerService.init(this.arts, this.dataSource);
                    this.loading = false;
                },
            });
    }

    /**
     * A group of functions needed to initialize the data showed in the table
     * @param loadFaces : boolean - Whether to load the faces or not
     * @param loadDistribution : boolean - Whether to load the distribution or not
     * @param fetchArts : boolean - Whether to fetch the arts or not
     */
    private fetchDataSource(loadFaces = true, loadDistribution = true, fetchArts = false): void {
        const clientId: number | null = this.formGroup.controls['client'].value;
        const opportunities = clientId
            ? this.opportunityService.mediaOwnerRequestRlValue[clientId]
            : this.opportunityService.getOpportunityIds();

        let facesObs: Observable<any> = of(null);
        let distributionObs: Observable<any> = of(null);

        this.artMinimumDurationFG = cloneFormGroup(this.artMinimumDurationFG);

        this.artMinimumDurationFG.valueChanges.subscribe((value) => {
            this.distributionSales.customDurationPerFace = value;
        });

        if (loadFaces) {
            facesObs = this.getUnitsFaces(opportunities);
        }

        if (loadDistribution) {
            distributionObs = this.getDistribution$(opportunities);
        }

        this.loading = true;

        forkJoin([facesObs, distributionObs]).subscribe({
            next: (responses: [any, Map<number, OpportunityFaceArtDates[]>]) => {
                const [facesResponse, distributionResponse] = responses;

                if (distributionResponse) {
                    this.facesDistribution = distributionResponse;

                    // Set the distribution for each face showed
                    if (!facesResponse) {
                        this.setDataSource(this.dataSource);
                    }

                    this.loading = false;
                }

                if (facesResponse) {
                    this.distributionSales.unitFacesAvailability = facesResponse.unitFacesAvailable;
                    this.setDataSource(facesResponse.faces);
                    this.resultsLength = facesResponse.total;
                }

                if (fetchArts) {
                    this.fetchArtDates();
                }
            },
        });
    }

    /**
     * Fill the form group with the values of the distribution and initialize the sales controller
     */
    private fillFormGroup() {
        this.distributionSales.saleType = FaceSaleType.REPRODUCTION;
        this.distributionSales.fillFormGroup(
            this.dataSource,
            this.distributionSales.unitFacesAvailability,
            'art_temporary'
        );

        if (this.opportunitySettings && !this.opportunitySettings.editable.distribution) {
            this.distributionSales.disable();
        }

        this.formGroup.controls['sale_type'].updateValueAndValidity();
    }

    private getDistribution(opportunityFaceId: number, opportunityArtId: number): OpportunityFaceArtDates | undefined {
        return this.facesDistribution.get(opportunityFaceId)?.find((art) => art.date.id === opportunityArtId);
    }

    /**
     * Fetch the API and transforms the response to get a map wich contains a relation between the opportunity_face_id with the
     * arts assigned to the opportunity face.
     * @returns Observable<Map<number, OpportunityFaceArtDates[]>> - Observable that stores the distribution of the faces
     */
    private getDistribution$(opportunities: number | number[]): Observable<Map<number, OpportunityFaceArtDates[]>> {
        return this.opportunitiesDistributionService
            .getAll({
                opportunities,
                fields: [
                    'id',
                    'opportunity.art',
                    'opportunity.face',
                    'sale_value',
                    'date',
                    'duration',
                    'art_temporary',
                    'with_schedule',
                    'with_reproductions',
                ],
                sort: {
                    id: SortDirection.DESC,
                },
                paginate: false,
            })
            .pipe(
                rxjsmap((response) => {
                    const faceDistribution = new Map<number, OpportunityFaceArtDates[]>();
                    const opportunityFaceArtsDatesGrouped = groupBy(response.data, 'opportunity.face.id');

                    Object.entries(opportunityFaceArtsDatesGrouped).forEach(([key, value]) => {
                        // Store the distribution given by the API
                        faceDistribution.set(Number(key), value);
                    });

                    this.opportunitiesDistributionService.distribution = faceDistribution;
                    this.updateArtDurationFG(opportunityFaceArtsDatesGrouped);
                    return faceDistribution;
                })
            );
    }

    private updateArtDurationFG(data: Dictionary<OpportunityFaceArtDates[]>): void {
        Object.entries(data).forEach(([key, value]) => {
            if (!value[0].opportunity.face.is_digital) return;

            // All durations of the face should be the same (except for video, carousel and sequence)
            const duration = Math.max(...value.map((v) => v.duration ?? 0));

            if (this.artMinimumDurationFG.controls[key] && !this.artMinimumDurationFG.controls[key]?.dirty) {
                this.artMinimumDurationFG.controls[key]?.setValue(duration);
            } else {
                this.artMinimumDurationFG.addControl(
                    key + '',
                    new FormControl(
                        {
                            value: duration,
                            disabled: true,
                        },
                        [Validators.required]
                    ) as FormControl
                );
            }

            this.toggleCustomDurationInputController(key, value);
        });
    }

    public getArtMinimumDurationTooltip(row: OpportunityFacesWithArts): string {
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

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(opportunities: number | number[]): Observable<{
        faces: OpportunityFace[];
        unitFacesAvailable: Map<number, any>;
        total: number;
    }> {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution', 'opportunity', 'client'],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            opportunities,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        return this.opportunityFacesService.getAll(params).pipe(
            switchMap((response) => {
                const ids = response.data.map((face) => {
                    if (face.face.type_element === 'digital' && !this.artMinimumDurationFG.get(face.id + '')) {
                        this.artMinimumDurationFG.addControl(
                            face.id + '',
                            new FormControl(
                                {
                                    value: face.face.setting.arts_minimum_duration,
                                    disabled: true,
                                },
                                [Validators.required]
                            ) as FormControl
                        );
                    }
                    return face.face.id;
                });

                return this.availabilityService
                    .getFacesFullAvailability(ids, this.opportunity!.start_date, this.opportunity!.finish_date)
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
    private handleDataControllers(type: 'assignArts' | 'assignFaces' | 'unassignFaces' | 'unassignArts') {
        switch (type) {
            case 'unassignArts':
                if (this.pendingRequest['assignArts']) {
                    this.pendingRequest['assignArts'] = false;
                }
                this.fetchDataSource(false, true, true);
                break;
            case 'assignArts':
                this.fetchArtDates();
                break;
            case 'assignFaces':
                if (this.pendingRequest['unassignFaces']) {
                    this.pendingRequest['unassignFaces'] = false;
                }

                this.fetchDataSource(true, false);
                break;
            case 'unassignFaces':
                if (this.pendingRequest['assignFaces']) {
                    this.pendingRequest['assignFaces'] = false;
                }
                this.artMinimumDurationFG = new FormGroup({});
                this.fetchDataSource(true, false);
                break;
        }
    }

    private handleFaceControllers() {
        // faces unassigned to the opportunity
        this.opportunityFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.isActive) {
                this.pendingRequest['unassignFaces'] = true;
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

    private handleGroupingTypeChange() {
        this.formGroup.get('grouping_type')?.valueChanges.subscribe((value: FaceGroupingType) => {
            if (value === FaceGroupingType.FACE) {
                this.viewMode = 'list';
                return;
            }
            this.viewMode = 'grouped';
            this.groupedFaces = [];
            this.opportunityFacesService
                .getGrouped({
                    opportunity_id: this.opportunity!.id,
                    grouped_by: value,
                    paginate: false,
                })
                .subscribe((response) => {
                    this.groupedFaces = response.data;
                });
        });
    }

    private newRequestHaveRelevantChanges(newOpportunity: Opportunity): boolean {
        if (!this.opportunity) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id', 'sale_type'];

        return requestKeys.some((key) => (this.opportunity as any)[key] !== (newOpportunity as any)[key]);
    }

    private opportunityFaceArtDate2OpportunityArtDates(
        opportunityFaceArtDate: OpportunityFaceArtDates
    ): OpportunityArtDates {
        return {
            id: opportunityFaceArtDate.date.id,
            children: opportunityFaceArtDate.date.children,
            start_date: opportunityFaceArtDate.date.start_date,
            finish_date: opportunityFaceArtDate.date.finish_date,
            art_temporary: opportunityFaceArtDate.art_temporary,
            opportunity: opportunityFaceArtDate.opportunity,
            created_at: opportunityFaceArtDate.date.created_at,
            updated_at: opportunityFaceArtDate.date.updated_at,
        };
    }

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

    private setDataSource(opportunityFaces: OpportunityFace[] | OpportunityFacesWithArts[]): void {
        this.dataSource = opportunityFaces.map((opportunityFace) => {
            let artsAssignedToFace = this.facesDistribution.get(opportunityFace.id) ?? [];
            const modificationsOnArts = this.artsManagerService.getFaceArtsModified(opportunityFace.id) ?? [];

            if (modificationsOnArts.length > 0) {
                modificationsOnArts.forEach((art) => {
                    if (isNil(art.id)) {
                        artsAssignedToFace.push(art);
                    } else {
                        artsAssignedToFace = artsAssignedToFace?.filter((a) => a.id !== art.id);
                    }
                });
            }

            if (!isUndefined(artsAssignedToFace) && opportunityFace.face.type_element === 'digital') {
                const artsWithDurationLowerThanMinimum = artsAssignedToFace.filter(
                    (art) => art.art_temporary.duration < opportunityFace.face.setting.arts_minimum_duration
                );

                artsWithDurationLowerThanMinimum.forEach((art) => {
                    this.artsWithDurationLowerThanMinimum.add(art.date.id + '|' + opportunityFace.id);
                });
            }

            if (opportunityFace.face.type_element === 'digital') {
                if (
                    this.artMinimumDurationFG.controls[opportunityFace.id + '']?.enabled &&
                    this.artMinimumDurationFG.controls[opportunityFace.id + '']?.value === null
                ) {
                    this.artMinimumDurationFG.controls[opportunityFace.id + '']?.setValue(
                        opportunityFace.face.setting.arts_minimum_duration,
                        {
                            emitEvent: false,
                        }
                    );
                    this.artMinimumDurationFG.controls[opportunityFace.id + '']?.markAsPristine();
                }

                this.toggleCustomDurationInputController(opportunityFace.id + '', artsAssignedToFace ?? []);
            }

            // Requested by Victor
            // Set the minimum duration based on the duration of an art that is not modifiable

            if (
                artsAssignedToFace &&
                artsAssignedToFace.length > 0 &&
                artsAssignedToFace.every((art) => {
                    const { type } = art.art_temporary;
                    return type === FileTypes.video || type === FileTypes.carousel || type === FileTypes.sequence;
                })
            ) {
                this.artMinimumDurationFG.controls[opportunityFace.id + '']?.setValue(
                    Math.max(...artsAssignedToFace.map((art) => art.art_temporary.duration))
                );
            }

            return {
                id: opportunityFace.id,
                face: opportunityFace.face,
                city: opportunityFace.city,
                unit: opportunityFace.unit,
                arts: artsAssignedToFace,
                opportunity: opportunityFace.opportunity,
                client: opportunityFace.client,
            };
        });

        if (this.arts.length > 0) {
            this.artsManagerService.init(this.arts, this.dataSource);
        }

        this.fillFormGroup();
        this.loading = false;
    }

    private updateOpportunityRangeDates(start_date?: string, finish_date?: string) {
        if (!start_date || !finish_date) return;

        const startDate = Dates.format(new Date(start_date + DateFormat.START_HOUR), DateFormat.DATE_03);
        const finishDate = Dates.format(new Date(finish_date + DateFormat.END_HOUR), DateFormat.DATE_03);
        this.formGroup.controls['range_dates'].setValue(`${startDate} - ${finishDate}`);

        this.timeInDays = Duration.convertRangeToReadableTime(start_date, finish_date, 1);
    }
}
