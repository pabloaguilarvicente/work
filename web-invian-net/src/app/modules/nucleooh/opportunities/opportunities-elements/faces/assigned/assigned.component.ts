/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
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
import { LockedFaceData, groupFaceLocked } from '@invian/components/lock-info/lock-info.model';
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
import {
    FaceSaleType,
    FaceSaleTypeDictionary,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { OpportunityFaceArtDates } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { NucAvailabilityService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/nuc-availability.service';
import { OpportunityFace } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { computeHarmonicAverage } from '@shared/functions/compute-harmonic-average';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays } from 'date-fns';
import { cloneDeep, debounce, groupBy, isNull, set, sumBy } from 'lodash-es';
import { Observable, Subject, forkJoin, map, of, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-faces-assigned',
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
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatCheckboxModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUnitsMapComponent,
        InvianFormSelectFieldComponent,
        InvianAvailabilityProgressComponent,
        InvianCallbackPipe,
        InvianNumbersPipe,
        InvianCurrenciesPipe,
        LockInfoComponent,
    ],
})
export class AssignedComponent implements OnInit, OnChanges, OnDestroy {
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

    @Input() hidden = false;
    @Input() opportunity!: Opportunity;
    @Input() opportunitySettings!: OpportunitySettings;
    @Input() search: string | null = '';
    @Input() viewMode: 'grid' | 'list' | 'map' | 'grouped' = 'list';
    /**
     * The paginator of the table
     */
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    /**
     * Columns of the table
     */
    assignedColumns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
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
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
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
            cell: 'sell_value',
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
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: true,
            hide: { label: 'media_owner.label', visible: true },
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

    public unitFacesBlocked = new Map<number, LockedFaceData[]>();

    /**
     * Subject to clean the map
     */
    cleanMap = new Subject<boolean>();
    /**
     * Form group that handles distribution type of faces
     */
    public distributionTypesFormGroup: FormGroup = new FormGroup({});
    public distributionTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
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
     * Set of opportunity faces being unassigned. Value is the opportunity face id
     */
    public unassign: Set<number> = new Set<number>();
    /**
     * Formatter to transform OpportunityFace to Face in order to be used on the map
     * @param data : OpportunityFace - The face to format
     * @returns
     */
    formatterToFace = (data: OpportunityFace) => {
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
    infoWindowsSettings: InfoWindowData = {
        type: 'assigned',
        rangeDatesAvailability: {
            start: this.opportunity?.start_date,
            end: this.opportunity?.finish_date,
        },
    };
    /**
     * Loading state of the component
     */
    public loading = false;
    /**
     * The faces of the opportunity
     */
    opportunityFaces: OpportunityFace[] = [];
    resultsLength = 0;
    /**
     * Service params to get the faces of the unit on the map
     */
    serviceParamsMap: ServiceParams = {
        route: 'nucleooh/v2/advertiser/opportunities/faces',
        params: {
            opportunities: this.opportunity?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'face.created_at', 'distance'],
        },
    };

    public readonly currency = Currencies.getCurrency();

    /**
     * Sort object of the table
     */
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    /**
     * Map of the faces availability
     * key: number - The face id
     */
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private opportunityService: OpportunitiesService,
        private opportunityFaceService: OpportunitiesFacesService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private availabilityService: NucAvailabilityService,
        private invianMessages: InvianMessagesService,
        private distributionTypesService: DistributionTypesService,
        public stepperService: StepperService,
        private lockInfoService: LockInfoV2Service
    ) {
        this.distributionTypesFormGroup = new FormGroup({});

        this.formGroup = new FormGroup({
            sale_type: new FormControl<FaceSaleType>(FaceSaleType.REPRODUCTION),
            availability_type: new FormControl<AvailabilityType>(AvailabilityType.PARTIAL),
            face_distribution_type: new FormControl('automatic'),
            selectable_faces: new FormControl<number>(1),
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['opportunity']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.opportunity', changes['opportunity']?.currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['opportunity'].currentValue.start_date,
                    end: changes['opportunity'].currentValue.finish_date,
                })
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
    }

    ngOnInit(): void {
        this.opportunityService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;

            if (!this.opportunitySettings.editable.faces) {
                this.assignedColumns = cloneDeep(set(this.assignedColumns, '[9].hide.visible', false));
                this.assignedColumns = cloneDeep(set(this.assignedColumns, '[8].hide.visible', true));
            }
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

        this.formGroup.controls['sale_type'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.handleVisualizationAttributeChange(value);
        });

        this.formGroup.controls['face_distribution_type'].valueChanges
            .pipe(takeUntil(this.onDestroy))
            .subscribe((value) => {
                if (!this.opportunitySettings.editable) return;
                this.assignedColumns = cloneDeep(set(this.assignedColumns, '[8].hide.visible', value === 'manual'));
            });
    }

    ngOnDestroy(): void {
        this.unassign.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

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
        const totalSeconds = sumBy(availability.availability, 'total_seconds');
        const totalHours = Math.round(totalSeconds / 3600);
        const duration =
            faceArts && faceArts.length > 0
                ? computeHarmonicAverage(faceArts.map((faceArt) => faceArt.art_temporary.duration))
                : settings.arts_minimum_duration;

        const defaultReps = Math.round(
            settings.guaranteed_reproductions * totalHours * (settings.arts_minimum_duration / duration)
        );
        return Math.round((defaultReps * 100 * settings.arts_minimum_duration) / totalSeconds);
    }

    getImpactsInfoTranslation(row: OpportunityFace, opportunity: Opportunity): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const totalImpacts = Math.round(
            row.face.setting.impacts_per_day *
                (differenceInDays(new Date(opportunity!.finish_date), new Date(opportunity!.start_date)) + 1)
        );
        return {
            impacts: Numbers.formatWithUnit(row.face.setting.impacts_per_day),
            rangeDate,
            totalImpacts: Numbers.formatWithUnit(totalImpacts),
        };
    }

    /**
     * Compute the data needed for the translation on the impacts per day column
     * @param row : OpportunityFace - Face on the table
     * @param opportunity : Opportunity : The opportunity
     * @returns
     */
    getReproductionsInfoTranslation(row: OpportunityFace, opportunity: Opportunity): any {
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
    getSort(value: Sort): void {
        this.sort = value;
    }

    hasChanges(): boolean {
        return this.opportunityFacesDistributionChanges.size > 0 || this.unassign.size > 0;
    }

    onCancel(): void {
        if (this.hidden) return;
        this.unassign.clear();
        this.cleanMap.next(false);

        this.opportunityFacesDistributionChanges.clear();
    }

    /**
     * Add every face selected on the map to the unassigned faces set
     * @param event : Face[] - The faces selected on the map
     */
    onMapSelectedFaces(event: Face[]): void {
        this.unassign.clear();
        event.forEach((face) => {
            this.unassign.add(face.assignmentId!);
        });
    }

    /**
     * Get faces of the page selected
     */
    onPageChange(): void {
        this.getUnitsFaces();
    }

    onSave(): void {
        if (this.hidden) return;
        this.loading = true;

        this.unassign.forEach((id) => {
            this.opportunityFacesDistributionChanges.delete(id);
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
    }

    /**
     * Handle the unassign face event from the map
     * @param faces : OpportunityFace[] - The selected faces
     */
    onSelectedFaces(faces: OpportunityFace[]): void {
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

        forkJoin(opportunities$).subscribe({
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
                opportunities: this.opportunityService.getOpportunityIds(),
                fields: [
                    'id',
                    'opportunity.art',
                    'opportunity.face',
                    'sale_value',
                    'date',
                    'art_temporary',
                    'with_schedule',
                    'with_reproductions',
                ],
                sort: {
                    [this.sort.active]: this.sort.direction,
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

                this.opportunityService.setSettingsByKey('fullfilled.faces', total);
                this.initDistributionTypesSelector(faces);
                this.unitFacesBlocked = unitFacesLocked;
                this.resultsLength = total;

                this.loading = false;
            },
        });
    }

    private getFacesBlocked(faces: number[]): Observable<ResponseI<LockedFaceData[]> | null> {
        if (faces.length === 0) return of(null);
        return this.lockInfoService.getAllNucleooh({
            faces: faces,
            ranges: {
                start: this.opportunity!.start_date,
                end: this.opportunity!.finish_date,
            },
            sort: {
                day: SortDirection.ASC,
            },
        });
    }

    /**
     * Get faces of the unit with availability
     */
    private getUnitsFacesObs(): Observable<{
        faces: OpportunityFace[];
        unitFacesAvailable: Map<number, any>;
        unitFacesLocked: Map<number, LockedFaceData[]>;
        total: number;
    }> {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution', 'client'],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            opportunities: this.opportunityService.getOpportunityIds() ?? this.opportunity!.id,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        return this.opportunityFaceService.getAll(params).pipe(
            switchMap((response) => {
                const ids = response.data.map((face) => face.face.id);

                return forkJoin([
                    this.availabilityService.getFacesFullAvailability(
                        ids,
                        this.opportunity!.start_date,
                        this.opportunity!.finish_date
                    ),
                    this.getFacesBlocked(ids),
                ]).pipe(
                    map(([availability, unitFacesLocked]) => {
                        const unitFacesBlocked = groupFaceLocked(ids, unitFacesLocked?.data ?? []);
                        if (!availability)
                            return {
                                faces: response.data,
                                unitFacesAvailable: new Map<number, any>(),
                                total: response.meta.total,
                                unitFacesLocked: unitFacesBlocked,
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
                            unitFacesLocked: unitFacesBlocked,
                        };
                    })
                );
            })
        );
    }

    private handleVisualizationAttributeChange(attribute: FaceSaleType): void {
        const currentHeader = this.assignedColumns[6].header.label;
        if (attribute.toString() + '.per_day' === currentHeader) {
            return;
        }
        let currentColumns = cloneDeep(this.assignedColumns);

        currentColumns = cloneDeep(set(currentColumns, '[6].header.label', attribute.toString() + '.per_day'));
        currentColumns = cloneDeep(
            set(currentColumns, '[6].header.key', 'face.setting.' + this.visualizationDictionary[attribute])
        );
        currentColumns = cloneDeep(set(currentColumns, '[6].hide.label', attribute.toString() + '.per_day'));

        currentColumns = cloneDeep(set(currentColumns, '[6].sortable', attribute !== FaceSaleType.SCREEN_PERCENTAGE));

        this.assignedColumns = cloneDeep(currentColumns);
    }

    private initDistributionTypesFormGroup(faces: OpportunityFace[]): FormGroup {
        const formGroup = new FormGroup({});
        faces.forEach((face) => {
            formGroup.addControl(
                face.id.toString(),
                new FormControl(this.distributionTypesFormGroup.get(face.id.toString())?.value ?? face.distribution.id)
            );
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
            this.distributionTypesService.getNucleooh().subscribe({
                next: (response) => {
                    this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);

                    this.distributionTypesSelector = cloneDeep(
                        set(this.distributionTypesSelector, 'dataSource', response.data)
                    );

                    if (!this.opportunitySettings.editable) {
                        this.distributionTypesFormGroup.disable();
                    }
                },
            });

            return;
        }

        this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);
    }
}
