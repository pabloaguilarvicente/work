/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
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
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockInfoComponent } from '@invian/components/lock-info/lock-info.component';
import { LockFace, LockedFaceData, groupFaceLocked } from '@invian/components/lock-info/lock-info.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesDiscountsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.service';
import { OpportunityFaceArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { OpportunityFace } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import {
    Opportunity,
    OpportunityFaceSettings,
    OpportunitySettings,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import {
    FACE_DISTRIBUTION_TYPES_CS,
    FaceDistributionType,
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { computeHarmonicAverage } from '@shared/functions/compute-harmonic-average';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays } from 'date-fns';
import { cloneDeep, debounce, groupBy, isArray, isBoolean, isNull, set } from 'lodash-es';
import { Observable, Subject, catchError, forkJoin, map, of, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-faces-assigned',
    templateUrl: './assigned.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        MatSelectModule,
        MatCheckboxModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        MatStepperModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUnitsMapComponent,
        InvianCurrenciesPipe,
        InvianCallbackPipe,
        InvianNumbersPipe,
        InvianFormSelectFieldComponent,
        InvianAvailabilityProgressComponent,
        LockInfoComponent,
    ],
    styles: `
        ::ng-deep .mat-column-distribution_type {
            min-width: 250px !important;
        }
    `,
})
export class AssignedComponent implements OnInit, OnChanges, OnDestroy {
    @Input() hidden = false;
    @Input() opportunity!: Opportunity;
    @Input() opportunitySettings!: OpportunitySettings;
    @Input() faceSettings: OpportunityFaceSettings = {
        face_distribution_type: FaceDistributionType.AUTOMATIC,
        grouping_type: FaceGroupingType.FACE,
        sale_type: FaceSaleType.REPRODUCTION,
        availability_type: AvailabilityType.PARTIAL,
    };
    @Input() search: string | null = '';
    @Input() viewMode: 'grid' | 'list' | 'map' | 'grouped' = 'list';
    @Input() reloadDistributionType = new Subject<void>();

    /**
     * The paginator of the table
     */
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    /**
     * Debounce function to get the faces of the unit
     */
    private getUnitsFacesDebounce = debounce(this.getUnitsFaces, 400, {
        leading: false,
        trailing: true,
    });
    /**
     * Subject to stop the subscription when the component is destroyed
     */
    private onDestroy = new Subject<void>();

    /**
     * Map that store the face distribution. Used to avoid error when deleting faces with arts assigned
     * key: number - The opportunity face id
     */
    protected faceDistribution = new Map<number, OpportunityFaceArtDates[]>();
    protected formGroup: FormGroup;

    /**
     * Columns of the table
     */
    public assignedColumns: Columns[] = [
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
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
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
            header: { key: 'face.setting.guaranteed_reproductions', label: 'reproductions.per_day' },
            cell: 'sale_value',
            type: 'template',
            sortable: true,
            hide: { label: 'reproductions.per_day', visible: true },
        },
        {
            header: { key: 'locked', label: 'lock.label' },
            cell: 'locked',
            type: 'template',
            sortable: false,
            hide: { label: 'lock.label', visible: true },
        },
        {
            header: { key: 'distribution_type', label: 'distribution_type.label' },
            cell: 'distribution_type',
            type: 'template',
            sortable: false,
            hide: { label: 'distribution_type.label', visible: false },
        },

        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];

    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;

    /**
     * Subject to clean the map
     */
    public cleanMap = new Subject<boolean>();

    private translateService = inject(TranslateService);

    /**
     * Form group that handles distribution type of faces
     */
    public distributionTypesFormGroup: FormGroup = new FormGroup({});
    public distributionTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => {
                return `${row.name} (${this.translateService.instant('distribution_types.' + row.type)})`;
            },
            captions: (row) => {
                if (row.impact_availability) {
                    return this.translateService.instant('impact_availability.label');
                }
                return this.translateService.instant('impact_availability.no');
            },
            disable: (row) => row.type === 'editable',
            tooltip: (row) => {
                if (row.type === 'editable') {
                    return this.translateService.instant('distribution_types.selectable_in_programmatic_campaigns');
                }
                return null;
            },
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
        dataSource: [],
    };

    /**
     * Map that store the opportunity faces whose distribution type has changed
     * key: number - The opportunity face id
     * value: number - The distribution type id
     */
    public opportunityFacesDistributionChanges = new Map<number, number>();

    /**
     * Map that store the opportunity faces whose lock status has changed
     * key: number - The face id
     * value: boolean - The lock status
     */
    public facesChangingLockStatus: Map<number, boolean> = new Map<number, boolean>();

    /**
     * Set of opportunity faces being unassigned. Value is the opportunity face id
     */
    public unassign: Set<number> = new Set<number>();
    /**
     * Formatter to transform OpportunityFace to Face in order to be used on the map
     * @param data : OpportunityFace - The face to format
     * @returns
     */
    public formatterToFace = (data: OpportunityFace) => {
        return {
            type_face: data.face.type,
            id: data.face.id,
            unit: data.unit,
            assignmentId: data.id,
        };
    };
    /**
     * Info windows settings for the map
     */
    public infoWindowsSettings: InfoWindowData = {
        type: 'assigned',
        rangeDatesAvailability: {
            start: this.opportunity?.start_date,
            end: this.opportunity?.finish_date,
        },
        showLock: true,
        id: this.opportunity?.id,
    };
    /**
     * Loading state of the component
     */
    public loading = false;
    /**
     * The faces of the opportunity
     */
    public opportunityFaces: OpportunityFace[] = [];
    public resultsLength = 0;
    /**
     * Service params to get the faces of the unit on the map
     */
    public serviceParamsMap: ServiceParams = {
        route: 'nucleooh/v2/opportunities/faces',
        params: {
            opportunities: this.opportunity?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'face.created_at', 'distance'],
        },
    };
    public readonly currency = Currencies.getCurrency();

    /**
     * Sort object of the table
     */
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    /**
     * Map of the faces availability
     * key: number - The face id
     */
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();
    public unitFacesBlocked = new Map<number, LockedFaceData[]>();

    public faceDistributionTypesSelectorConfig: SelectorConfig = FACE_DISTRIBUTION_TYPES_CS;

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private opportunitiesService: OpportunitiesService,
        private opportunityFaceService: OpportunitiesFacesService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private availabilityService: AvailabilityService,
        private invianMessages: InvianMessagesService,
        private distributionTypesService: DistributionTypesService,
        public stepperService: StepperService,
        private lockInfoService: LockInfoV2Service,
        private opportunitiesDiscountsService: OpportunitiesDiscountsService
    ) {
        this.distributionTypesFormGroup = new FormGroup({});

        this.formGroup = new FormGroup({
            selectable_faces: new FormControl<number>(1),
        });
    }

    ngOnInit(): void {
        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'readonly', !this.opportunitySettings.editable.faces)
            );

            // Show/Hide column delete option
            const deleteOptionColumnIdx = this.assignedColumns.findIndex(
                (column) => column.header.key === 'delete_option'
            );
            this.assignedColumns = cloneDeep(
                set(
                    this.assignedColumns,
                    `[${deleteOptionColumnIdx}].hide.visible`,
                    this.opportunitySettings.editable.faces
                )
            );
        });

        this.opportunityFaceService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getUnitsFaces();
        });

        this.opportunitiesDistributionService.distribution.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            if (!isNull(value)) {
                this.faceDistribution = value;
                return;
            }

            if (this.opportunitySettings.mode === 'create') {
                this.opportunitiesDistributionService.distribution = new Map();
                return;
            }

            this.getDistribution$().subscribe((distribution) => {
                this.opportunitiesDistributionService.distribution = distribution;
            });
        });

        // Handle the reload of the distribution type
        this.reloadDistributionType.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getOpportunitiesFaces();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['opportunity']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.opportunities', changes['opportunity']?.currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['opportunity'].currentValue.start_date,
                    end: changes['opportunity'].currentValue.finish_date,
                })
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'id', changes['opportunity'].currentValue.id)
            );

            this.getUnitsFaces();
        }

        if (changes['search'] && !changes['search'].firstChange && !this.hidden) {
            this.matPaginator.firstPage();
            this.getUnitsFacesDebounce();
        }

        if (
            (changes['viewMode']?.currentValue === 'map' && changes['viewMode']?.previousValue !== 'map') ||
            (changes['viewMode']?.currentValue !== 'map' && changes['viewMode']?.previousValue === 'map') ||
            changes['hidden']?.currentValue
        ) {
            this.unassign.clear();
            this.cleanMap.next(false);
        }

        if (changes['faceSettings']?.currentValue) {
            // Show/Hide column face distribution type
            const distributionTypeColumnIdx = this.assignedColumns.findIndex(
                (column) => column.header.key === 'distribution_type'
            );
            this.assignedColumns = cloneDeep(
                set(
                    this.assignedColumns,
                    `[${distributionTypeColumnIdx}].hide.visible`,
                    changes['faceSettings']?.currentValue.face_distribution_type === FaceDistributionType.MANUAL ||
                        !this.opportunitySettings.editable.faces
                )
            );

            this.handleVisualizationAttributeChange(changes['faceSettings']?.currentValue.sale_type);
        }
    }

    ngOnDestroy(): void {
        this.unassign.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFacesBlocked(faces: number[]): Observable<ResponseI<LockedFaceData[]> | null> {
        if (faces.length === 0) return of(null);
        return this.lockInfoService.getAll({
            faces: faces,
            ranges: {
                start: this.opportunity!.start_date,
                end: this.opportunity!.finish_date,
            },
            sort: {
                day: SortDirection.ASC,
            },
            paginate: false,
        });
    }

    private onSaveLockStatusChange(map: Map<number, boolean>): Observable<any> {
        if (map.size === 0) return of(false);

        const bodiesToLock: LockFace[] = [];
        const opportunities$: Observable<any>[] = [];

        Array.from(map.entries()).forEach(([faceId, lock]) => {
            if (lock) {
                bodiesToLock.push({ units_faces_id: faceId, opportunities_id: this.opportunity.id, all_faces: false });
            } else {
                opportunities$.push(
                    this.lockInfoService.unlock({
                        units_faces_id: faceId,
                        opportunities_id: this.opportunity.id,
                        all_faces: false,
                    })
                );
            }
            this.unitFacesBlocked.delete(faceId);
        });

        if (bodiesToLock.length > 0) {
            opportunities$.push(this.lockInfoService.lock(bodiesToLock));
        }

        const anotherMap = cloneDeep(map);
        return sendObservablesInSequence(opportunities$).pipe(
            switchMap((responses) => {
                this.facesChangingLockStatus.clear();

                if (responses.some((response) => response.error)) {
                    this.invianMessages.error(responses.find((response) => response.error)!.message);

                    return of(false);
                }

                responses.forEach((response) => {
                    if (isArray(response.data)) {
                        Array.from(anotherMap.keys()).forEach((key) => {
                            this.unitFacesBlocked.set(
                                key,
                                response.data.filter((x: any) => x.face.id === key)
                            );
                        });
                        return;
                    }

                    if (isBoolean(response.data)) {
                        Array.from(anotherMap.keys()).forEach((key) => {
                            this.unitFacesBlocked.set(Number(key), []);
                        });
                        return;
                    }
                });
                this.facesChangingLockStatus.clear();
                this.invianMessages.success(responses[0].message);

                return of(true);
            }),
            catchError(() => of(false))
        );
    }

    /**
     * Adjusts the pagination based on the length of removed items.
     *
     * @param removedLength The number of items that were removed.
     */
    private adjustPagination(removedLength: number): void {
        const pageSize = this.pageSizeService.getPageSizeValue();
        const totalItems = this.resultsLength - removedLength;

        if (totalItems === 0) {
            this.matPaginator.pageIndex = 0;
        } else if (this.matPaginator.pageIndex * pageSize >= totalItems) {
            this.matPaginator.pageIndex = Math.floor(totalItems / pageSize);
        }
    }

    /**
     * Used to avoid deleting faces with arts assigned
     * @returns : Observable<Map<number, OpportunityFaceArtDates[]> - The distribution of the faces
     */
    private getDistribution$(): Observable<Map<number, OpportunityFaceArtDates[]>> {
        return this.opportunitiesDistributionService
            .getAll({
                opportunities: this.opportunity!.id,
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
                sort: {
                    id: SortDirection.ASC,
                },
                paginate: false,
            })
            .pipe(
                map((response) => {
                    const faceDistribution = new Map<number, OpportunityFaceArtDates[]>();
                    const valueGrouped = groupBy(response.data, 'opportunity.face.id');

                    Object.entries(valueGrouped).forEach((entries) => {
                        const [key, value] = entries;
                        faceDistribution.set(Number(key), value as any);
                    });
                    return faceDistribution;
                })
            );
    }

    /**
     * Get faces of the unit
     * TODO: Avoid load when is creating mode and its the first time entering the tab
     */
    private getUnitsFaces(): void {
        if (this.loading) return;

        this.loading = true;

        this.getUnitsFacesObs().subscribe({
            next: ({ faces, unitFacesAvailable, total, unitFacesLocked }) => {
                this.unitFacesAvailable = unitFacesAvailable;

                this.opportunityFaces = faces;

                this.opportunitiesService.setSettingsByKey('fullfilled.faces', total);
                this.initDistributionTypesSelector(faces);
                this.unitFacesBlocked = unitFacesLocked;

                this.resultsLength = total;

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Get faces of the unit with availability and locked status
     */
    private getUnitsFacesObs(): Observable<{
        faces: OpportunityFace[];
        unitFacesAvailable: Map<number, any>;
        unitFacesLocked: Map<number, LockedFaceData[]>;
        total: number;
    }> {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution'],
            sort: { [this.sort.active]: this.sort.direction },
            contains: {
                fields: ['unit.name', 'unit.address'],
                text: this.search,
            },
            opportunities: this.opportunity!.id,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize,
        };

        return this.opportunityFaceService.getAll(params).pipe(
            switchMap((response) => {
                const ids = response.data.map((face) => face.face.id);

                return forkJoin([
                    this.availabilityService
                        .getFacesFullAvailability(
                            ids,
                            this.opportunity!.start_date,
                            this.opportunity!.finish_date,
                            true
                        )
                        .pipe(catchError(() => of(null))),
                    this.getFacesBlocked(ids),
                ]).pipe(
                    map(([availability, unitFacesLocked]) => {
                        const unitFacesBlocked = groupFaceLocked(ids, unitFacesLocked?.data ?? []);

                        if (!availability) {
                            return {
                                faces: response.data,
                                unitFacesAvailable: new Map<number, any>(),
                                total: response.meta.total,
                                unitFacesLocked: unitFacesBlocked,
                            };
                        }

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
                            unitFacesLocked: unitFacesBlocked,
                            total: response.meta.total,
                        };
                    })
                );
            })
        );
    }

    /**
     * Handles the change of the visualization attribute and updates the columns accordingly.
     *
     * @param attribute The new attribute to visualize.
     */
    private handleVisualizationAttributeChange(attribute: FaceSaleType): void {
        const saleValueColumnIdx = this.assignedColumns.findIndex((column) => column.cell === 'sale_value');

        const currentHeader = this.assignedColumns[saleValueColumnIdx].header.label;
        if (attribute.toString() + '.per_day' === currentHeader) {
            return;
        }

        let currentColumns = cloneDeep(this.assignedColumns);

        currentColumns = cloneDeep(
            set(currentColumns, `[${saleValueColumnIdx}].header.label`, attribute.toString() + '.per_day')
        );
        currentColumns = cloneDeep(
            set(
                currentColumns,
                `[${saleValueColumnIdx}].header.key`,
                'face.setting.' + this.visualizationDictionary[attribute]
            )
        );
        currentColumns = cloneDeep(
            set(currentColumns, `[${saleValueColumnIdx}].hide.label`, attribute.toString() + '.per_day')
        );

        currentColumns = cloneDeep(
            set(currentColumns, `[${saleValueColumnIdx}].sortable`, attribute !== FaceSaleType.SCREEN_PERCENTAGE)
        );

        this.assignedColumns = cloneDeep(currentColumns);
    }

    private initDistributionTypesFormGroup(faces: OpportunityFace[]): FormGroup {
        const formGroup = new FormGroup({});
        faces.forEach((face) => {
            formGroup.addControl(face.id.toString(), new FormControl(face.distribution.id));
        });

        formGroup.valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((values: any) => {
            Object.keys(values).forEach((key) => {
                const value = values[key] as number;

                if (this.distributionTypesFormGroup.get(key)?.dirty) {
                    this.opportunityFacesDistributionChanges.set(Number(key), value);
                }
            });
        });

        return formGroup;
    }

    private initDistributionTypesSelector(faces: OpportunityFace[]): void {
        if (faces.length === 0) {
            return;
        }

        if (this.distributionTypesSelector.dataSource && this.distributionTypesSelector.dataSource.length === 0) {
            // Call the service
            this.distributionTypesService.getAll().subscribe({
                next: (response) => {
                    this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);

                    this.distributionTypesSelector = cloneDeep(
                        set(this.distributionTypesSelector, 'dataSource', response.data)
                    );

                    if (!this.opportunitySettings.editable.faces) {
                        this.distributionTypesFormGroup.disable();
                    }
                },
            });

            return;
        }

        this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);
    }

    private getOpportunitiesFaces(): void {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution'],
            sort: { [this.sort.active]: this.sort.direction },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            opportunities: this.opportunity!.id,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };
        this.opportunityFaceService.getAll(params).subscribe({
            next: (response) => {
                this.opportunityFaces = response.data;
                this.initDistributionTypesSelector(response.data);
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

    /**
     * This function come from distribution-sales.service.ts
     */
    public computeAverageScreenPercentage(
        settings: FaceSettings,
        availability: UnitFaceAvailability,
        faceArts: OpportunityFaceArtDates[]
    ): number {
        if (!faceArts || faceArts.length === 0 || availability.availability.length === 0) {
            return 0;
        }
        const duration =
            faceArts && faceArts.length > 0
                ? computeHarmonicAverage(faceArts.map((a) => a.art_temporary.duration))
                : settings.arts_minimum_duration;
        const totalSeconds = Math.max(...availability.availability.map((a) => a.total_seconds));
        const defaultReps = Math.trunc(settings.guaranteed_reproductions * (settings.arts_minimum_duration / duration));
        return parseFloat(((defaultReps * 100 * settings.arts_minimum_duration) / totalSeconds).toFixed(2));
    }

    public computeImpactsPerDay(row: OpportunityFace, faceAvailability: UnitFaceAvailability | null): number {
        if (!row.face?.setting || !faceAvailability || faceAvailability.availability.length === 0) return 0;

        const totalSeconds =
            row.face.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
        const impactsPerHour = row.face.setting.impacts_per_day ?? 0;
        const impactsPerDay = (impactsPerHour / 3600) * totalSeconds;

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

    public getImpactsInfoTranslation(
        row: OpportunityFace,
        opportunity: Opportunity,
        faceAvailability: UnitFaceAvailability
    ): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const impactsPerHour = row.face.setting?.impacts_per_day ?? 0;
        const totalSeconds =
            row.face.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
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
     * @param row : OpportunityFace - Face on the table
     * @param opportunity : Opportunity : The opportunity
     * @returns
     */
    public getReproductionsInfoTranslation(row: OpportunityFace, opportunity: Opportunity): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const totalImpacts = Math.round(
            row.face.setting.guaranteed_reproductions *
                (differenceInDays(new Date(opportunity!.finish_date), new Date(opportunity!.start_date)) + 1)
        );
        return {
            reproductions: Numbers.formatWithUnit(row.face.setting.guaranteed_reproductions),
            rangeDate,
            averageReproductions: Numbers.formatWithUnit(totalImpacts),
        };
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    public hasChanges(): boolean {
        return (
            this.opportunityFacesDistributionChanges.size > 0 ||
            this.unassign.size > 0 ||
            this.facesChangingLockStatus.size > 0
        );
    }

    public onCancel(): void {
        if (this.hidden) return;
        this.unassign.clear();
        this.cleanMap.next(false);

        this.opportunityFacesDistributionChanges.clear();

        this.facesChangingLockStatus = new Map<number, boolean>();
    }

    public onMapChangeLockStatus(value: Record<number, boolean>): void {
        if (this.hidden) return;

        Object.keys(value).forEach((key) => {
            this.onChangeLockStatus(value[Number(key)], Number(key));
        });
    }

    public onChangeLockStatus(lock: boolean, faceId: number): void {
        //If the status is the same, remove it from facesBeingBlocked

        const isAlreadyBlocked = this.unitFacesBlocked.get(faceId)!.some((face: LockedFaceData) => {
            return face.opportunity.id === this.opportunity?.id;
        });

        if (isAlreadyBlocked && !lock) {
            this.facesChangingLockStatus.set(faceId, false);
            return;
        }

        if (!isAlreadyBlocked && lock) {
            this.facesChangingLockStatus.set(faceId, true);
            return;
        }

        this.facesChangingLockStatus.delete(faceId);
    }

    /**
     * Add every face selected on the map to the unassigned faces set
     * @param event : Face[] - The faces selected on the map
     */
    public onMapSelectedFaces(event: Face[]): void {
        this.unassign.clear();
        event.forEach((face) => {
            this.unassign.add(face.assignmentId!);
        });
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(): void {
        this.pageSizeService.setPageSize(this.matPaginator.pageSize);
        this.getUnitsFaces();
    }

    public onSave(): void {
        if (this.hidden) return;
        this.loading = true;

        this.unassign.forEach((id) => {
            this.opportunityFacesDistributionChanges.delete(id);
            this.facesChangingLockStatus.delete(id);
        });

        this.onUnassignFace(Array.from(this.unassign.values()));

        if (this.opportunityFacesDistributionChanges.size > 0) {
            const opportunities$ = Array.from(this.opportunityFacesDistributionChanges.entries()).map(
                ([key, value]) => {
                    return this.opportunityFaceService.update(key, {
                        distribution_types_id: value,
                    });
                }
            );

            sendObservablesInSequence(opportunities$).subscribe({
                next: (responses) => {
                    this.invianMessages.success(responses[0].message);

                    this.loading = false;
                    this.opportunityFacesDistributionChanges.clear();
                },
                error: () => {
                    this.loading = false;
                },
            });
        }

        this.onSaveLockStatusChange(this.facesChangingLockStatus).subscribe({
            next: () => {
                this.facesChangingLockStatus.clear();
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Handle the unassign face event from the map
     * @param faces : OpportunityFace[] - The selected faces
     */
    public onSelectedFaces(faces: OpportunityFace[]): void {
        faces.forEach((face) => {
            this.unassign.add(face.id!);
        });
    }

    /**
     * Handle unassigment of faces
     * @param ids : number[] - The ids of the faces to unassign
     */
    public onUnassignFace(ids: number[]): void {
        if (ids.length === 0) {
            this.loading = false;
            return;
        }

        const opportunities$ = ids.map((id: number) => {
            return this.opportunityFaceService.delete(id);
        });

        sendObservablesInSequence(opportunities$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.loading = false;
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }

                this.opportunityFaceService.onDelete = Array.from(this.unassign.values());

                this.unassign.clear();
                this.adjustPagination(ids.length);

                this.getUnitsFaces();

                // Get opportunity discounts
                this.getOpportunityDiscounts();
            },
            error: () => {
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.unassign.clear();
                this.loading = false;
            },
        });
    }
}
