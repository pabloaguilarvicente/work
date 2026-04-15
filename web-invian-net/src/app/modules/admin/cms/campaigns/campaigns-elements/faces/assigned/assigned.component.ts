/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, inject, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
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
    UnitFaceAvailability,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import {
    CampaignFace,
    CampaignFaceSettings,
    FaceDistributionType,
    FaceSaleType,
    FaceSaleTypeDictionary,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { computeHarmonicAverage } from '@shared/functions/compute-harmonic-average';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays, isBefore, startOfDay } from 'date-fns';
import { cloneDeep, debounce, groupBy, isNull, set } from 'lodash-es';
import { catchError, Observable, of, map as rxjsmap, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'campaign-faces-assigned',
    templateUrl: './assigned.component.html',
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
        MatCheckbox,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUnitsMapComponent,
        InvianCurrenciesPipe,
        InvianCallbackPipe,
        InvianNumbersPipe,
        InvianFormSelectFieldComponent,
        InvianAvailabilityProgressComponent,
    ],
    styles: `
        ::ng-deep .mat-column-distribution_type {
            min-width: 250px !important;
        }
    `,
})
export class AssignedComponent implements OnInit, OnChanges, OnDestroy {
    /**
     * Determines if the component is hidden. Use to avoid fetching data when the component is visible again
     */
    @Input() hidden = false;
    /**
     * The campaign created or updated
     */
    @Input() campaign!: Campaign;
    /**
     * The face settings of the campaign
     * editable: boolean - If the faces are editable
     * selectable_faces: string - The number of faces that can be selected on the map when user use the selectes tools
     */
    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
        sale_type: FaceSaleType.REPRODUCTION,
        availability_type: AvailabilityType.PARTIAL,
    };
    /**
     * The search text
     */
    @Input() search: string | null = null;
    /**
     * The view mode of the component
     */
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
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
     * key: number - The campaign face id
     */
    protected faceDistribution = new Map<number, CampaignFaceArtDates[]>();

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
            header: { key: 'distribution_type', label: 'distribution_type.label' },
            cell: 'distribution_type',
            type: 'template',
            sortable: false,
            hide: { label: 'distribution_type.label', visible: true },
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
    public distributionTypesFormGroup: FormGroup;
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
            disable: (row) => this.campaign.origin === Origin.INVIAN && row.type === 'editable',
            tooltip: (row) => {
                if (this.campaign.origin === Origin.INVIAN && row.type === 'editable') {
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
     * Map that store the campaign faces whose distribution type has changed
     * key: number - The campaign face id
     * value: number - The distribution type id
     */
    public campaignFacesDistributionChanges = new Map<number, number>();

    /**
     * Set of faces to unassign. Used to send these faces to distribution tab. Is the campaign face id
     */
    private unassignedFaces = new Set<number>();

    /**
     * Formatter to transform CampaignFace to Face in order to be used on the map
     * @param data : CampaignFace - The face to format
     * @returns
     */
    public formatterToFace = (data: CampaignFace) => {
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
            start: this.campaign?.start_date,
            end: this.campaign?.finish_date,
        },
    };

    /**
     * Loading state of the component
     */
    public loading = false;

    /**
     * The faces of the campaign
     */
    public campaignFaces: CampaignFace[] = [];
    public resultsLength = 0;

    /**
     * Service params to get the faces of the unit on the map
     */
    public serviceParamsMap: ServiceParams = {
        route: 'campaigns/units/faces',
        params: {
            campaigns: this.campaign?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'face.created_at', 'distance', 'collision'],
        },
    };

    /**
     * Sort object of the table
     */
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    /**
     * Map of the faces availability
     * key: number - The face id
     */
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();

    /**
     * Set of faces being unassigned
     */
    public campaignFacesBeingUnassigned: Set<number> = new Set<number>();
    /**
     * The campaign settings
     */
    public campaignSettings!: CampaignSettings;

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private campaignService: CampaignsService,
        private campaignFaceService: CampaignsFacesService,
        private campaignsDistributionService: CampaignsDistributionService,
        private availabilityService: AvailabilityService,
        private invianMessages: InvianMessagesService,
        private distributionTypesService: DistributionTypesService,
        public stepperService: StepperService
    ) {
        this.distributionTypesFormGroup = new FormGroup({});
    }

    ngOnInit(): void {
        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });

        this.campaignFaceService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getUnitsFaces();
        });

        this.campaignsDistributionService.distribution.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            if (!isNull(value)) {
                this.faceDistribution = value;
                return;
            }

            if (this.campaignSettings.mode === 'create') {
                this.campaignsDistributionService.distribution = new Map();
                return;
            }

            this.getDistribution$().subscribe((distribution) => {
                this.campaignsDistributionService.distribution = distribution;
            });
        });

        this.reloadDistributionType.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getCampaignsUnitsFaces();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.campaigns', changes['campaign']?.currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['campaign'].currentValue.start_date,
                    end: changes['campaign'].currentValue.finish_date,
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
            this.campaignFacesBeingUnassigned.clear();
            this.unassignedFaces.clear();
            this.cleanMap.next(false);
        }

        if (changes['faceSettings']?.currentValue) {
            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'readonly', !changes['faceSettings']?.currentValue.editable)
            );

            // Show/Hide column delete option
            const deleteOptionColumnIdx = this.assignedColumns.findIndex(
                (column) => column.header.key === 'delete_option'
            );
            this.assignedColumns = cloneDeep(
                set(
                    this.assignedColumns,
                    `[${deleteOptionColumnIdx}].hide.visible`,
                    changes['faceSettings']?.currentValue.editable
                )
            );

            // Show/Hide column face distribution type
            const distributionTypeColumnIdx = this.assignedColumns.findIndex(
                (column) => column.header.key === 'distribution_type'
            );
            this.assignedColumns = cloneDeep(
                set(
                    this.assignedColumns,
                    `[${distributionTypeColumnIdx}].hide.visible`,
                    changes['faceSettings']?.currentValue.face_distribution_type === FaceDistributionType.MANUAL ||
                        !changes['faceSettings']?.currentValue.editable
                )
            );

            this.handleVisualizationAttributeChange(changes['faceSettings']?.currentValue.sale_type);
        }
    }

    ngOnDestroy(): void {
        this.campaignFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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

    private getCampaignsUnitsFaces(): void {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution'],
            sort: { [this.sort.active]: this.sort.direction },
            contains: {
                fields: ['unit.name', 'unit.address'],
                text: this.search,
            },
            campaigns: this.campaign!.id,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        this.campaignFaceService.getCampaignsUnitsFaces(params).subscribe({
            next: (response) => {
                this.campaignFaces = response.data;
                this.initDistributionTypesSelector(response.data);
            },
        });
    }

    /**
     * Used to avoid deleting faces with arts assigned
     * @returns : Observable<Map<number, CampaignFaceArtDates[]> - The distribution of the faces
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

                Object.entries(campaignFaceArtsDatesGrouped).forEach((entries) => {
                    const [key, value] = entries;
                    faceDistribution.set(Number(key), value as any);
                });
                return faceDistribution;
            })
        );
    }

    /**
     * Get faces of the unit
     */
    private getUnitsFaces(): void {
        if (this.loading) return;

        this.loading = true;

        this.getUnitsFacesObs().subscribe({
            next: ({ faces, unitFacesAvailable, total }) => {
                this.unitFacesAvailable = unitFacesAvailable;

                this.campaignFaces = faces;

                this.campaignService.setCampaignSettingsByKey('fullfilled.faces', total);
                this.initDistributionTypesSelector(faces);

                this.resultsLength = total;

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Get faces of the unit
     */
    private getUnitsFacesObs(): Observable<{
        faces: CampaignFace[];
        unitFacesAvailable: Map<number, any>;
        total: number;
    }> {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'city', 'distribution', 'collisions', 'measures'],
            sort: { [this.sort.active]: this.sort.direction },
            contains: {
                fields: ['unit.name', 'unit.address'],
                text: this.search,
            },
            campaigns: this.campaign!.id,
            paginate: true,
            offset: this.matPaginator.pageIndex + 1,
            limit: this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize,
        };

        return this.campaignFaceService.getCampaignsUnitsFaces(params).pipe(
            switchMap((response) => {
                const ids = response.data.map((face) => face.face.id);

                return this.availabilityService
                    .getFacesFullAvailability(ids, this.campaign!.start_date, this.campaign!.finish_date, true)
                    .pipe(
                        rxjsmap((availability) => {
                            if (!availability) {
                                return {
                                    faces: response.data,
                                    unitFacesAvailable: new Map<number, any>(),
                                    total: response.meta.total,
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
                        }),
                        catchError(() => {
                            return of({
                                faces: response.data,
                                unitFacesAvailable: new Map<number, any>(),
                                total: response.meta.total,
                            });
                        })
                    );
            })
        );
    }

    private initDistributionTypesSelector(faces: CampaignFace[]): void {
        if (faces.length === 0) {
            return;
        }

        if (this.distributionTypesSelector.dataSource && this.distributionTypesSelector.dataSource.length === 0) {
            // Call the service
            const params = {
                paginate: false,
            };
            this.distributionTypesService.getAll(params).subscribe({
                next: (response) => {
                    this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);

                    this.distributionTypesSelector = cloneDeep(
                        set(this.distributionTypesSelector, 'dataSource', response.data)
                    );

                    if (!this.faceSettings.editable) {
                        this.distributionTypesFormGroup.disable();
                    }
                },
            });

            return;
        }

        this.distributionTypesFormGroup = this.initDistributionTypesFormGroup(faces);
    }

    /**
     * Initializes a FormGroup for managing distribution types based on given campaign faces.
     * Each face's distribution ID is added as a control in the FormGroup.
     * Subscribes to value changes of the FormGroup and updates campaign face distribution changes
     * for controls that have been modified.
     *
     * @param faces - An array of CampaignFace objects used to initialize the FormGroup.
     * @returns A FormGroup with controls for each face's distribution type.
     */
    private initDistributionTypesFormGroup(faces: CampaignFace[]): FormGroup {
        const formGroup = new FormGroup({});
        faces.forEach((face) => {
            formGroup.addControl(face.id.toString(), new FormControl(face.distribution.id));
        });

        formGroup.valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((values: any) => {
            Object.keys(values).forEach((key) => {
                const value = values[key] as number;

                if (this.distributionTypesFormGroup.get(key)?.dirty) {
                    this.campaignFacesDistributionChanges.set(Number(key), value);
                }
            });
        });

        return formGroup;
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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCancel(): void {
        if (this.hidden) return;
        this.campaignFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        this.cleanMap.next(false);
    }

    public onSave(): void {
        if (this.hidden) return;
        this.loading = true;
        this.onUnassignFace(Array.from(this.campaignFacesBeingUnassigned.values()));

        if (this.campaignFacesDistributionChanges.size > 0) {
            const requests$ = Array.from(this.campaignFacesDistributionChanges.entries()).map(([key, value]) => {
                return this.campaignFaceService.updateCampaignsUnitsFaces(key, value);
            });

            sendObservablesInSequence(requests$).subscribe({
                next: (responses) => {
                    this.invianMessages.success(responses[0].message);
                    this.cleanMap.next(false);
                    this.loading = false;
                    this.campaignFacesDistributionChanges.clear();
                },
                error: () => {
                    this.loading = false;
                },
            });
        }
    }

    public hasChanges(): boolean {
        return this.campaignFacesDistributionChanges.size > 0 || this.campaignFacesBeingUnassigned.size > 0;
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Compute the data needed for the translation on the impacts per day column
     * @param row : CampaignFace - Face on the table
     * @param campaign : Campaign : The campaign
     * @returns
     */
    public getReproductionsInfoTranslation(row: CampaignFace, campaign: Campaign): any {
        const rangeDate = Duration.convertRangeToReadableTime(campaign.start_date, campaign.finish_date, 1);
        const totalImpacts = Math.round(
            row.face.setting.guaranteed_reproductions *
                (differenceInDays(new Date(campaign!.finish_date), new Date(campaign!.start_date)) + 1)
        );
        return {
            reproductions: Numbers.format(row.face.setting.guaranteed_reproductions),
            rangeDate,
            averageReproductions: Numbers.format(totalImpacts),
        };
    }

    public getImpactsInfoTranslation(
        row: CampaignFace,
        campaign: Campaign,
        faceAvailability: UnitFaceAvailability
    ): any {
        const rangeDate = Duration.convertRangeToReadableTime(campaign.start_date, campaign.finish_date, 1);
        const impactsPerHour = row.face.setting?.impacts_per_day ?? 0;
        const totalSeconds =
            row.face.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
        const impactsPerDay = (impactsPerHour / 3600) * totalSeconds;
        const totalImpacts = Math.round(
            impactsPerDay * (differenceInDays(new Date(campaign!.finish_date), new Date(campaign!.start_date)) + 1)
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
     * This function come from distribution-sales.service.ts
     */
    public computeAverageScreenPercentage(
        settings: FaceSettings,
        availability: UnitFaceAvailability,
        faceArts: CampaignFaceArtDates[]
    ): number {
        if (!faceArts || faceArts.length === 0 || availability.availability.length === 0) {
            return 0;
        }
        const duration =
            faceArts && faceArts.length > 0
                ? computeHarmonicAverage(faceArts.map((a) => a.art.duration))
                : settings.arts_minimum_duration;
        const totalSeconds = Math.max(...availability.availability.map((a) => a.total_seconds));
        const defaultReps = Math.round(settings.guaranteed_reproductions * (settings.arts_minimum_duration / duration));
        return parseFloat(((defaultReps * 100 * settings.arts_minimum_duration) / totalSeconds).toFixed(2));
    }

    public computeImpactsPerDay(row: CampaignFace, faceAvailability: UnitFaceAvailability | null): number {
        if (!row.face?.setting || !faceAvailability || faceAvailability.availability.length === 0) return 0;

        const totalSeconds =
            row.face.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
        const impactsPerHour = row.face.setting.impacts_per_day ?? 0;
        const impactsPerDay = (impactsPerHour / 3600) * totalSeconds;

        return Numbers.toFixed(impactsPerDay, 2);
    }

    public computeSlot(settings: FaceSettings, faceAvailability: UnitFaceAvailability | null): number {
        if (!settings || !faceAvailability || faceAvailability.availability.length === 0) return 0;

        const arts_minimum_duration = settings.arts_minimum_duration;

        if (arts_minimum_duration <= 0) return 0;

        const today = startOfDay(new Date());

        const required_slots = faceAvailability.availability.reduce((acc, curr) => {
            // If the total seconds or available seconds are less than or equal to 0, we skip it
            if (curr.total_seconds <= 0 || curr.available_seconds <= 0) return acc;

            const date = new Date(curr.date + DateFormat.START_HOUR);

            // If the date is before today, we skip it
            if (isBefore(date, today)) return acc;

            // Calculate the slot based on the available seconds and total seconds
            const slot = (curr.available_seconds / curr.total_seconds) * arts_minimum_duration;
            // If the slot is greater than 1, we consider it as 1 slot, otherwise we take the slot value
            return acc + (slot > 1 ? 1 : slot);
        }, 0);

        if (required_slots === 0) return 0;

        // Average slots
        const average_slots =
            required_slots /
            faceAvailability.availability.filter((a) => {
                const date = new Date(a.date + DateFormat.START_HOUR);
                if (isBefore(date, today) || a.total_seconds <= 0) return false;
                return true;
            }).length;

        return Numbers.toFixed(average_slots, 2);
    }

    /**
     * Add every face selected on the map to the unassigned faces set
     * @param event : Face[] - The faces selected on the map
     */
    public onMapSelectedFaces(event: Face[]): void {
        this.campaignFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        event.forEach((face) => {
            this.campaignFacesBeingUnassigned.add(face.assignmentId!);
            this.unassignedFaces.add(face.assignmentId!);
        });
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(): void {
        this.pageSizeService.setPageSize(this.matPaginator.pageSize);
        this.getUnitsFaces();
    }

    /**
     * Handle the unassign face event from the map
     * @param faces : CampaignFace[] - The selected faces
     */
    public onSelectedFaces(faces: CampaignFace[]): void {
        faces.forEach((face) => {
            this.campaignFacesBeingUnassigned.add(face.id!);
            this.unassignedFaces.add(face.id);
        });
    }

    /**
     * Handle unassigment of faces
     * @param ids : number[] - The ids of the faces to unassign
     */
    public onUnassignFace(ids: number[]): void {
        if (ids.length === 0) return;

        const requests$ = ids.map((id: number) => {
            return this.campaignFaceService.deleteCampaignsUnitsFaces(id);
        });

        sendObservablesInSequence(requests$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.loading = false;
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.campaignFacesBeingUnassigned.clear();

                this.campaignFaceService.onDelete = Array.from(this.unassignedFaces.values());

                this.unassignedFaces.clear();

                const isOnLastPage = this.checkIfWasInLastPage(this.resultsLength, this.resultsLength - ids.length);

                if (!isNull(isOnLastPage)) {
                    this.matPaginator.pageIndex = isOnLastPage;
                }

                this.getUnitsFaces();
            },
            error: () => {
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.campaignFacesBeingUnassigned.clear();
                this.unassignedFaces.clear();
                this.loading = false;
            },
        });
    }
}
