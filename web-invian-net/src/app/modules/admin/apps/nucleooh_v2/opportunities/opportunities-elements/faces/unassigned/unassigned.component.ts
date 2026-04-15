/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import {
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    AvailabilityType,
    computeFaceAvailabilityData,
    FaceAvailability,
    UnitFaceAvailability,
} from '@invian/components/availability/availability-progress/availability.model';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockInfoComponent } from '@invian/components/lock-info/lock-info.component';
import { groupFaceLocked, LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesDiscountsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.service';
import { defaultFacesFilters } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/faces.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import {
    Opportunity,
    OpportunityFaceSettings,
    OpportunitySettings,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityLockedFaceType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import {
    AVAILABILITY_CS,
    FaceDistributionType,
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
    GROUPED_FACES_CS,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    AssignDistributionTypeDialogComponent,
    FormArrayValueData,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/assign-distribution-type/assign-distribution-type.component';
import { assignFacesToDistributionTypes } from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/unassigned.component';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { MinMax } from '@shared/models/simple.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays } from 'date-fns';
import { cloneDeep, isNil, isNull, set } from 'lodash-es';
import { catchError, of, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-faces-unassigned',
    templateUrl: './unassigned.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatPaginatorModule,
        MatFormFieldModule,
        MatStepperModule,
        MatSelectModule,
        MatCheckboxModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianTableComponent,
        InvianUnitsMapComponent,
        InvianCurrenciesPipe,
        InvianCallbackPipe,
        InvianNumbersPipe,
        InvianAvailabilityProgressComponent,
        LockInfoComponent,
    ],
})
export class UnassignedComponent implements OnInit, OnChanges, OnDestroy {
    @Input() hidden = false;
    @Input() filters?: QueryParams;
    @Input() opportunity!: Opportunity;
    @Input() search: string | null = '';
    @Input() viewMode: 'grid' | 'list' | 'map' | 'grouped' = 'list';
    @Input() opportunitySettings!: OpportunitySettings;
    @Input() faceSettings: OpportunityFaceSettings = {
        face_distribution_type: FaceDistributionType.AUTOMATIC,
        grouping_type: FaceGroupingType.FACE,
        sale_type: FaceSaleType.REPRODUCTION,
        availability_type: AvailabilityType.PARTIAL,
    };

    @Output() isGrouped = new EventEmitter<any>();
    @Output() loadData = new EventEmitter<number>();

    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    /**
     * Indicates if the component has to reload the data.
     * This occurs when the user unassign a face from the assigned faces table.
     */
    private hasToReload = false;
    // Properties for the map view
    private onDestroy = new Subject<void>();

    public formGroup: FormGroup;
    public availabilityTypeSelectorConfig: SelectorConfig = AVAILABILITY_CS;
    public cleanMap = new Subject<boolean>();
    public columnsUnassigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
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
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'availability_time', label: 'availability.label' },
            cell: 'availability_time',
            type: 'template',
            sortable: false,
            hide: { label: 'availability.label', visible: true },
        },
        {
            header: { key: 'locked', label: 'lock.label' },
            cell: 'locked',
            type: 'template',
            sortable: false,
            hide: { label: 'lock.label', visible: true },
        },
        {
            header: { key: 'setting.guaranteed_reproductions', label: 'reproductions.per_day' },
            cell: 'sale_value',
            type: 'template',
            sortable: true,
            hide: { label: 'reproductions.per_day', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'selectable',
            sortable: false,
            hide: { label: 'add', visible: true },
            settings: {
                isSelectedColumn: () => this.allSelected,
            },
        },
    ];
    public countryCode = '';

    public allSelected = false;
    /**
     * Currency to show the price
     */
    public readonly currency = Currencies.getCurrency();
    public facesLength = 0;
    /**
     * Fast filters to show in the filter menu. The advanced filters are created dynamically
     */
    public filterColumns: FilterColumns[] = [];
    /**
     * Config for the grouping type select field
     */
    public groupingTypesSelectorConfig: SelectorConfig = GROUPED_FACES_CS;
    public infoWindowsSettings: InfoWindowData = {
        type: 'unassigned',
        showLock: true,
    };
    /**
     * List of faces grouped by the grouping type selected
     */
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };
    public loading = false;
    public rowsBeingAdded = new Map<number, Face>();
    public serviceParamsMap: ServiceParams = {
        route: 'units/faces',
        params: {
            fields: ['id', 'unit', 'type_face', 'distance', 'type_element', 'enabled'],
            assigned_nucleooh_opportunities: {
                [this.opportunity?.id ?? 0]: false,
            },
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();
    public unitFacesBlocked = new Map<number, LockedFaceData[]>();
    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        public stepperService: StepperService,
        private unitFacesService: UnitFacesService,
        private invianMessages: InvianMessagesService,
        private availabilityService: AvailabilityService,
        private opportunityFaceService: OpportunitiesFacesService,
        private lockInfoService: LockInfoV2Service,
        private matDialog: MatDialog,
        private opportunitiesDiscountsService: OpportunitiesDiscountsService,
        private opportunitiesService: OpportunitiesService,
        private translateService: TranslateService
    ) {
        this.formGroup = new FormGroup({
            selectable_faces: new FormControl<number>(1),
        });
    }

    ngOnInit(): void {
        this.opportunityFaceService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });

        this.createAdvancedFilters();
        this.getConfigurationSummary();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['opportunity']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.assigned_nucleooh_opportunities', {
                    [changes['opportunity'].currentValue.id ?? 0]: false,
                })
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['opportunity'].currentValue.start_date,
                    end: changes['opportunity'].currentValue.finish_date,
                })
            );

            this.getUnitsFaces();
        }

        // If the view mode changes to map, we have to clear the rows being added because
        // those views handle the faces in a different way.
        if (
            (changes['viewMode']?.currentValue === 'map' && changes['viewMode']?.previousValue !== 'map') ||
            (changes['viewMode']?.currentValue !== 'map' && changes['viewMode']?.previousValue === 'map') ||
            changes['hidden']?.currentValue
        ) {
            this.rowsBeingAdded.clear();
            this.cleanMap.next(false);
        }

        if (
            (changes['filters']?.currentValue && !changes['filters']?.firstChange) ||
            (changes['search'] && !changes['search'].firstChange && !this.hidden)
        ) {
            if (this.viewMode === 'map') {
                this.serviceParamsMap = cloneDeep(
                    set(this.serviceParamsMap, 'params', {
                        ...this.serviceParamsMap.params,
                        ...this.filters,
                    })
                );

                return;
            }

            this.matPaginator.firstPage();
            this.getUnitsFaces();
        }

        if (changes['hidden']?.currentValue === false && this.hasToReload) {
            this.hasToReload = false;
            this.getUnitsFaces();
        }

        if (changes['faceSettings']?.currentValue) {
            this.handleVisualizationAttributeChange(changes['faceSettings']?.currentValue.sale_type);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Create the advanced filters using the tags, the occupation and the inventory
     */
    private createAdvancedFilters(): void {
        const defaultFilters = cloneDeep(defaultFacesFilters);
        this.filterColumns = cloneDeep(defaultFilters);

        // TODO: commented until update tag usage
        // const params = {
        //     fields: ['id', 'name', 'parent_id'],
        //     sort: { created_at: SortDirection.DESC },
        //     paginate: false,
        // };
        // this.tagService.getAll(params).subscribe({
        //     next: (response) => {
        //         if (!response) {
        //             this.filterColumns = cloneDeep(defaultFilters);
        //             return;
        //         }

        //         const children = response.data.filter((tag) => tag.parent_id);
        //         const parents = response.data.filter((tag) => !tag.parent_id);

        //         parents.forEach((tag) => {
        //             defaultFilters.push({
        //                 type: 'advanced',
        //                 filter: tag.id.toString() ?? '-',
        //                 label: tag.name ?? '-',
        //                 searchable: true,
        //                 cleanable: true,
        //                 multiple: false,
        //                 fieldConfig: {
        //                     value: 'id',
        //                     labels: 'name',
        //                 },
        //                 dataSource: children.filter((child) => child.parent_id === tag.id),
        //             });
        //         });

        //         this.filterColumns = cloneDeep(defaultFilters);
        //     },
        //     error: () => {
        //         this.filterColumns = cloneDeep(defaultFilters);
        //     },
        // });
    }

    private getConfigurationSummary(): void {
        if (!this.opportunity) return;

        const params = {
            ranges: {
                start: Dates.format(new Date(this.opportunity!.start_date), DateFormat.DATE_01),
                end: Dates.format(new Date(this.opportunity!.finish_date), DateFormat.DATE_01),
            },
        };
        this.unitFacesService.getConfigurationSummary(params).subscribe({
            next: (response) => {
                this.limitsForRanges = {
                    price: response.data.price ?? { min: 0, max: 0 },
                    impacts: {
                        min: Math.round(((response.data.impacts?.min ?? 0) * 24) / 1000),
                        max: Math.round(((response.data.impacts?.max ?? 0) * 24) / 1000),
                    },
                    reproductions: {
                        min: Math.round(response.data.reproductions?.min ?? 0),
                        max: Math.round(response.data.reproductions?.max ?? 0),
                    },
                };
            },
        });
    }

    /**
     * Checks if the current page was the last page before the data was updated.
     * @param previousItemsLength The length of the previous data items.
     * @param currentItemsLength The length of the current data items.
     * @returns The index of the new last page if the current page was the last page before the data was updated, otherwise null.
     */
    private checkIfWasInLastPage(previousItemsLength: number, currentItemsLength: number): number | null {
        if (this.matPaginator.pageIndex === 0) {
            return null;
        }

        const pageSize = this.pageSizeService.getPageSizeValue();
        const lastPage = Math.ceil(previousItemsLength / pageSize);

        const currentLastPage = Math.ceil(currentItemsLength / pageSize);

        if (this.matPaginator.pageIndex + 1 === lastPage && lastPage > currentLastPage) {
            return currentLastPage > 0 ? currentLastPage - 1 : 0;
        }

        return null;
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): void {
        if (this.hidden || !this.opportunity) return;

        this.loading = true;

        let faces: number[] = [];
        this.unitFacesService
            .getUnitFaces(this.getParams())
            .pipe(
                switchMap((response: PaginatedResponse<Face[]>) => {
                    this.unitFaces = response.data;

                    const total = response.meta?.total ?? response.data.length;

                    this.loadData.emit(total);
                    this.facesLength = total;

                    if (response.data.length === 0) {
                        this.loading = false;
                        return of(null);
                    }

                    faces = response.data.map((face) => face.id);
                    const staticFaces = response.data
                        .filter((face) => face.type_element === 'static')
                        .map((face) => face.id);

                    return sendObservablesInSequence([
                        this.availabilityService
                            .getFacesFullAvailability(
                                faces,
                                this.opportunity!.start_date,
                                this.opportunity!.finish_date,
                                true
                            )
                            .pipe(catchError(() => of(null))),
                        this.lockInfoService.getAll({
                            faces: staticFaces,
                            ranges: {
                                start: this.opportunity!.start_date,
                                end: this.opportunity!.finish_date,
                            },
                            sort: {
                                day: SortDirection.ASC,
                            },
                            paginate: false,
                        }),
                    ]);
                })
            )
            .subscribe({
                next: (response) => {
                    if (!response) {
                        this.loading = false;
                        return;
                    }

                    const [availability, blocked] = response as [
                        ResponseI<Record<string, FaceAvailability[]>>,
                        ResponseI<LockedFaceData[]>,
                    ];

                    if (blocked && !blocked.error) {
                        this.unitFacesBlocked = groupFaceLocked(faces, blocked.data);
                    }

                    if (availability) {
                        this.handleFacesAvailability(availability, faces);
                    }

                    this.loading = false;

                    const unitFacesFiltered = this.unitFaces.filter((row) => {
                        return !this.isAddBtnDisabled(row) && this.rowsBeingAdded.has(row.id);
                    });

                    this.allSelected =
                        unitFacesFiltered.length > 0 &&
                        unitFacesFiltered.every((row) => this.rowsBeingAdded.has(row.id));
                },
                error: () => {
                    this.loading = false;
                },
            });
    }

    public selecteColumnChange(event: boolean): void {
        this.allSelected = event;
        if (event) {
            const toAdd = this.unitFaces.filter(
                (row) => !this.rowsBeingAdded.has(row.id) && !this.isAddBtnDisabled(row)
            );
            const mapToAdd = new Map(toAdd.map((row) => [row.id, row]));
            this.rowsBeingAdded = new Map([...this.rowsBeingAdded, ...mapToAdd]);
        } else {
            const mapCopy = this.rowsBeingAdded;

            this.unitFaces.forEach((row) => {
                mapCopy.delete(row.id);
            });
            this.rowsBeingAdded = mapCopy;
        }
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['unit.name', 'unit.address'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize,
            assigned_nucleooh_opportunities: { [this.opportunity.id]: false },
        };

        const params = setParams(queryParams, this.filters);

        return params;
    }

    private handleFacesAvailability(response: ResponseI<Record<string, FaceAvailability[]>>, faces: number[]): void {
        const unitFacesAvailable = new Map<number, UnitFaceAvailability>();

        faces.forEach((faceId, index) => {
            const faceAvailabilityArr = response.data[faceId + ''] ?? [];
            unitFacesAvailable.set(
                Number(faceId),
                computeFaceAvailabilityData(
                    faceAvailabilityArr,
                    this.unitFaces[index].setting!,
                    {
                        start: this.opportunity!.start_date,
                        end: this.opportunity!.finish_date,
                    },
                    this.unitFaces[index].type_element
                )
            );
        });

        this.unitFacesAvailable = unitFacesAvailable;
    }

    private handleVisualizationAttributeChange(attribute: FaceSaleType): void {
        const saleValueColumnIdx = this.columnsUnassigned.findIndex((column) => column.cell === 'sale_value');
        const currentHeader = this.columnsUnassigned[saleValueColumnIdx].header.label;

        if (
            attribute.toString() + '.per_day' === currentHeader ||
            attribute.toString() === FaceSaleType.SCREEN_PERCENTAGE.toString()
        ) {
            return;
        }

        let currentColumns = cloneDeep(this.columnsUnassigned);

        currentColumns = cloneDeep(
            set(currentColumns, `[${saleValueColumnIdx}].header.label`, attribute.toString() + '.per_day')
        );
        currentColumns = cloneDeep(
            set(
                currentColumns,
                `[${saleValueColumnIdx}].header.key`,
                'setting.' + this.visualizationDictionary[attribute]
            )
        );
        currentColumns = cloneDeep(
            set(currentColumns, `[${saleValueColumnIdx}].hide.label`, attribute.toString() + '.per_day')
        );

        this.columnsUnassigned = cloneDeep(currentColumns);
    }

    private postAssignFace(response: FormArrayValueData[]): void {
        if (this.rowsBeingAdded.size === 0) return;

        this.loading = true;

        const requests$ = assignFacesToDistributionTypes(response, Array.from(this.rowsBeingAdded.values()), {
            opportunities_id: this.opportunity?.id,
        }).map((body) => this.opportunityFaceService.create(body));

        sendObservablesInSequence(requests$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.opportunityFaceService.onCreate = responses.map((response) => response.data);

                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }

                const isOnLastPage = this.checkIfWasInLastPage(
                    this.facesLength,
                    this.facesLength - this.rowsBeingAdded.size
                );

                if (!isNull(isOnLastPage)) {
                    this.matPaginator.pageIndex = isOnLastPage;
                }

                this.rowsBeingAdded.clear();
                this.getUnitsFaces();

                // Get opportunity discounts
                this.getOpportunityDiscounts();
            },
            error: () => {
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.loading = false;
                this.rowsBeingAdded.clear();
            },
        });
    }

    /**
     * Get opportunity discounts
     */
    private getOpportunityDiscounts(): void {
        if (!this.opportunity) return;

        const params = {
            opportunities: this.opportunity.id,
        };
        this.opportunitiesDiscountsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.opportunitiesService.opportunityDiscounts = response.data[0];
                } else {
                    this.opportunitiesService.opportunityDiscounts = null;
                }
            },
            error: () => {
                this.opportunitiesService.opportunityDiscounts = null;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getImpactsInfoTranslation(
        row: Face,
        opportunity: Opportunity,
        faceAvailability: UnitFaceAvailability | null
    ): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const impactsPerHour = row.setting?.impacts_per_day ?? 0;

        let totalSeconds = 0;
        if (row.type_element === 'digital') {
            totalSeconds =
                faceAvailability && faceAvailability.availability.length > 0
                    ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                    : 0;
        } else {
            totalSeconds = 86400;
        }

        const impactsPerDay = (impactsPerHour / 3600) * totalSeconds;
        const totalImpacts = Math.round(
            impactsPerDay *
                (differenceInDays(new Date(opportunity!.finish_date), new Date(opportunity!.start_date)) + 1)
        );

        return {
            impactsPerHour: Numbers.format(impactsPerHour),
            impactsPerDay: Numbers.formatWithUnit(impactsPerDay),
            duration: Duration.convertSecondsToReadableTime(totalSeconds),
            rangeDate: rangeDate,
            totalImpacts: Numbers.formatWithUnit(totalImpacts),
        };
    }

    /**
     * Compute the data needed for the translation on the impacts per day column
     * @param row : CampaignFace - Face on the table
     * @param opportunity : Opportunity : The opportunity
     * @returns
     */
    public getReproductionsInfoTranslation(row: Face, opportunity: Opportunity): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const totalImpacts = Math.round(
            row.setting!.guaranteed_reproductions *
                (differenceInDays(new Date(opportunity!.finish_date), new Date(opportunity!.start_date)) + 1)
        );
        return {
            reproductions: Numbers.formatWithUnit(row.setting!.guaranteed_reproductions),
            rangeDate,
            averageReproductions: Numbers.formatWithUnit(totalImpacts),
        };
    }

    public computeImpactsPerDay(row: Face, faceAvailability: UnitFaceAvailability | null): number {
        if (!row.setting || !faceAvailability || faceAvailability.availability.length === 0) return 0;

        const totalSeconds =
            row.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
        const impactsPerDay = ((row.setting?.impacts_per_day ?? 0) / 3600) * totalSeconds;

        return Numbers.toFixed(impactsPerDay, 2);
    }

    public computeSlot(settings: FaceSettings, availability: UnitFaceAvailability | null): number {
        if (!settings || !availability || availability.availability.length === 0) return 0;

        const arts_minimum_duration = settings.arts_minimum_duration;

        if (arts_minimum_duration === 0) return 0;

        const required_slots = availability.availability.reduce((acc, curr) => {
            if (curr.total_seconds === 0 || curr.available_seconds === 0) return acc;
            // Calculate the slot based on the available seconds and total seconds
            const slot = (curr.available_seconds / curr.total_seconds) * arts_minimum_duration;
            // If the slot is greater than 1, we consider it as 1 slot, otherwise we take the slot value
            return acc + (slot > 1 ? 1 : slot);
        }, 0);

        if (required_slots === 0) return 0;

        // Average slots
        return Number(
            (required_slots / availability.availability.filter((a) => a.total_seconds > 0).length).toFixed(2)
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getUnitsFaces();
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(): void {
        this.pageSizeService.setPageSize(this.matPaginator.pageSize);
        this.getUnitsFaces();
    }

    public hasChanges(): boolean {
        return this.rowsBeingAdded.size > 0;
    }

    public isAddBtnDisabled(face: Face): boolean {
        const unitFaceAvailable = this.unitFacesAvailable.get(face.id);

        // Si no se encuentra la disponibilidad de la cara
        if (!unitFaceAvailable) return true;

        // Si la cara no tiene configuracion
        if (isNil(face.setting)) return true;

        // Si la cara esta deshabilitada
        if (!face.enabled) return true;

        // Si el tipo de oportunidad es PRIORITY_DEAL
        if (this.opportunity.type.options.faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL) {
            return false;
        }

        // Si se busca disponibilidad TOTAL y la cara no esta disponible en su TOTALIDAD
        if (
            this.faceSettings.availability_type === AvailabilityType.TOTAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.TOTAL
        ) {
            return true;
        }

        // Si la cara es estatica y la disponibilidad es parcial
        if (face.type_element === 'static' && unitFaceAvailable.availability_type === AvailabilityType.PARTIAL) {
            return true;
        }

        // Si se busca disponibilidad PARCIAL y la cara no esta disponible PARCIALMENTE o TOTALMENTE
        if (
            this.faceSettings.availability_type === AvailabilityType.PARTIAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.PARTIAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.TOTAL
        ) {
            return true;
        }

        // Si la cara esta bloqueada por una oportunidad aprobada
        if (
            this.unitFacesBlocked.has(face.id) &&
            this.unitFacesBlocked.get(face.id)!.some((blockedFace) => blockedFace.type === 'approval')
        ) {
            return true;
        }

        return false;
    }

    public getMatTooltip(face: Face): string {
        const unitFaceAvailable = this.unitFacesAvailable.get(face.id);

        // Si no se encuentra la disponibilidad de la cara
        if (!unitFaceAvailable) return 'loading';

        // Si la cara esta deshabilitada
        if (!face.enabled) return 'face.disabled';

        // Si el tipo de oportunidad es PRIORITY_DEAL
        if (this.opportunity.type.options.faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL) {
            return 'add';
        }

        // Si se busca disponibilidad TOTAL y la cara no esta disponible en su TOTALIDAD
        if (
            this.faceSettings.availability_type === AvailabilityType.TOTAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.TOTAL
        ) {
            return 'availability.not_available_total';
        }

        // Si la cara es estatica y la disponibilidad es parcial
        if (face.type_element === 'static' && unitFaceAvailable.availability_type === AvailabilityType.PARTIAL) {
            return 'availability.static_can_not_be_partial';
        }

        // Si se busca disponibilidad PARCIAL y la cara no esta disponible PARCIALMENTE o TOTALMENTE
        if (
            this.faceSettings.availability_type === AvailabilityType.PARTIAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.PARTIAL &&
            unitFaceAvailable.availability_type !== AvailabilityType.TOTAL
        ) {
            return (
                this.translateService.instant('availability.not_available_partially') +
                (face.type_element === 'digital' ? this.translateService.instant('schedule.check_unit_face') : '')
            );
        }

        // Si la cara esta bloqueada por una oportunidad aprobada
        if (
            this.unitFacesBlocked.has(face.id) &&
            this.unitFacesBlocked.get(face.id)!.some((blockedFace) => blockedFace.type === 'approval')
        ) {
            return 'lock.belong_to_approval_request';
        }

        // Si la cara esta cargando
        if (this.rowsBeingAdded.has(face.id)) return 'loading.label';

        return 'add';
    }

    public onAssignFace(faces: Face[], clear = false): void {
        if (clear) this.rowsBeingAdded.clear();

        faces.forEach((face) => {
            this.rowsBeingAdded.set(face.id, face);
        });
    }

    public onCancel(): void {
        if (this.hidden) return;

        this.rowsBeingAdded.clear();
        this.cleanMap.next(false);
    }

    public onSave(): void {
        if (this.hidden) return;

        this.matDialog
            .open(AssignDistributionTypeDialogComponent, {
                autoFocus: false,
                maxHeight: '90vh',
                maxWidth: '450px',
                width: '100%',
                data: {
                    size: this.rowsBeingAdded.size,
                },
            })
            .afterClosed()
            .subscribe((response: FormArrayValueData[]) => {
                if (!response) {
                    this.loading = false;
                    return;
                }
                this.postAssignFace(response);
            });
    }
}
