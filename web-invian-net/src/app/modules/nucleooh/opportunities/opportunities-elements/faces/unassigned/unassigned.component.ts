/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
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
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    AvailabilityType,
    FaceAvailability,
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterRangeComponent } from '@invian/components/filter-menu/filter-range/filter-range.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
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
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    FaceGroupingType,
    FaceSaleType,
    FaceSaleTypeDictionary,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face, IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { NucAvailabilityService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/nuc-availability.service';
import {
    AVAILABILITY_DS,
    GROUPED_FACES_CS,
} from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.service';
import {
    AssignDistributionTypeComponent,
    NucAssignDistributionCloseValue,
} from '@modules/nucleooh/opportunities/opportunities-elements/faces/unassigned/assign-distribution-type/assign-distribution-type.component';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { MinMax } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays, isAfter, startOfDay } from 'date-fns';
import { cloneDeep, omit, set } from 'lodash-es';
import { Subject, of, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-faces-unassigned',
    templateUrl: './unassigned.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        NgTemplateOutlet,
        MatSelectModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatCheckboxModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        InvianFilterRangeComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianMediaFilesComponent,
        InvianTableComponent,
        InvianUnitsMapComponent,
        InvianCurrenciesPipe,
        InvianNumbersPipe,
        InvianCallbackPipe,
        InvianAvailabilityProgressComponent,
        LockInfoComponent,
    ],
})
export class UnassignedComponent implements OnInit, OnChanges, OnDestroy {
    /**
     * Indicates if the component has to reload the data.
     * This occurs when the user unassign a face from the assigned faces table.
     */
    private hasToReload = false;
    // Properties for the map view
    private onDestroy = new Subject<void>();

    protected formGroup: FormGroup;

    @Input() hidden = false;
    @Input() opportunity!: Opportunity;
    @Input() opportunitySettings!: OpportunitySettings;
    @Input() search: string | null = '';
    @Input() viewMode: 'grid' | 'list' | 'map' | 'grouped' = 'list';
    @Output() isGrouped = new EventEmitter<any>();
    @Output() loadData = new EventEmitter<number>();
    @Output() selectedClient = new EventEmitter<number>();
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public unitFacesBlocked = new Map<number, LockedFaceData[]>();
    public availabilityDataSource = AVAILABILITY_DS;
    public cleanMap = new Subject<boolean>();
    public columnsUnassigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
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
            header: { key: 'locked', label: 'lock.label' },
            cell: 'locked',
            type: 'template',
            sortable: false,
            hide: { label: 'lock.label', visible: true },
        },
        {
            header: { key: 'setting.guaranteed_reproductions', label: 'reproductions.per_day' },
            cell: 'sell_value',
            type: 'template',
            sortable: true,
            hide: { label: 'reproductions.per_day', visible: true },
        },
        {
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: true,
            hide: { label: 'media_owner.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];
    public countryCode = '';
    /**
     * Currency to show the price
     */
    public readonly currency = Currencies.getCurrency();

    public facesLength = 0;
    /**
     * Fast filters to show in the filter menu. The advanced filters are created dynamically
     */
    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'element_types',
            label: 'element_type.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'static',
                    name: 'static.label',
                },
                {
                    key: 'digital',
                    name: 'digital.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'nucleooh/v2/advertiser/units/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'nucleooh/v2/advertiser/l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'nucleooh/v2/advertiser/units/faces/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
    ];

    clientsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    public filters: QueryParams = {};

    /**
     * Config for the grouping type select field
     */
    public groupingTypesSelectorConfig: SelectorConfig = GROUPED_FACES_CS;
    public infoWindowsSettings: InfoWindowData = {
        type: 'unassigned',
        showLock: false,
    };
    /**
     * List of faces grouped by the grouping type selected
     */
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };
    loading = false;
    public rowsBeingAdded = new Map<number, IFace | Face>();
    //TODO: Check if the serviceParamsMap is being used
    public serviceParamsMap: ServiceParams = {
        route: 'nucleooh/v2/advertiser/units/faces',
        params: {
            fields: ['id', 'unit', 'type_face', 'distance'],
            assigned_nucleooh_opportunities: {
                [this.opportunity?.id ?? 0]: false,
            },
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();
    protected readonly visualizationDictionary: Record<string, string> = FaceSaleTypeDictionary;

    constructor(
        public pageSizeService: PageSizeService,
        public stepperService: StepperService,
        private invianMessages: InvianMessagesService,
        private availabilityService: NucAvailabilityService,
        private opportunityFaceService: OpportunitiesFacesService,
        private opportunityService: OpportunitiesService,
        private matDialog: MatDialog,
        private clientsService: ClientsService,
        private lockInfoService: LockInfoV2Service
    ) {
        this.formGroup = new FormGroup({
            grouping_type: new FormControl(FaceGroupingType.FACE),
            availability_type: new FormControl(AvailabilityType.PARTIAL),
            selectable_faces: new FormControl<number>(1),
            sale_type: new FormControl(FaceSaleType.REPRODUCTION),
            client: new FormControl<number | null>(null),
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['opportunitySettings']?.currentValue && this.formGroup.controls['client'].value === null) {
            const dataSource = this.clientsService
                .getNucleoohClients()
                .opportunities.filter((client) => this.opportunityService.getMediaOwnerIds().includes(client.id));

            set(this.clientsFilter, 'dataSource', dataSource);

            this.formGroup.controls['client'].setValue(dataSource[0].id);
        }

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

        if (changes['search'] && !changes['search'].firstChange && !this.hidden) {
            this.matPaginator.firstPage();
            this.getUnitsFaces();
        }

        if (changes['hidden']?.currentValue === false) {
            if (this.hasToReload) {
                this.hasToReload = false;
                this.getUnitsFaces();
            }

            this.formGroup.controls['grouping_type'].setValue(FaceGroupingType.FACE);
        }
    }

    ngOnInit(): void {
        this.opportunityFaceService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });

        this.formGroup.controls['sale_type'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.handleVisualizationAttributeChange(value);
        });

        this.formGroup.controls['grouping_type'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.isGrouped.emit({
                face_grouping_type: value,
                availability_type: this.formGroup.get('availability_type')?.value,
            });
        });

        this.selectedClient.emit(this.formGroup.get('client')?.value ?? this.opportunity.id);

        this.getConfigurationSummary();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    getImpactsInfoTranslation(row: Face, opportunity: Opportunity): any {
        const rangeDate = Duration.convertRangeToReadableTime(opportunity.start_date, opportunity.finish_date, 1);
        const totalImpacts = Math.round(
            row.setting!.impacts_per_day *
                (differenceInDays(new Date(opportunity!.finish_date), new Date(opportunity!.start_date)) + 1)
        );
        return {
            impacts: Numbers.formatWithUnit(row.setting!.impacts_per_day),
            rangeDate,
            totalImpacts: Numbers.formatWithUnit(totalImpacts),
        };
    }

    getMatTooltip(face: Face): string {
        if (!this.unitFacesAvailable.get(face.id)) return 'loading.label';

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            isAfter(startOfDay(new Date()), new Date(this.opportunity!.start_date + DateFormat.START_HOUR))
        ) {
            return 'availability.not_available_total';
        }

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            face.type_element === 'digital' &&
            this.unitFacesAvailable
                .get(face.id)
                ?.availability.some(
                    (availability) =>
                        availability.available_seconds <
                        face.setting!.arts_minimum_duration * face.setting!.guaranteed_reproductions
                )
        ) {
            return 'availability.not_available_total';
        }

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            face.type_element === 'static' &&
            this.unitFacesAvailable.get(face.id)?.available_percentage === 0
        ) {
            return 'availability.not_available_total';
        }

        if (
            this.formGroup.get('availability_type')?.value === 'partially' &&
            this.unitFacesAvailable.get(face.id)?.available_percentage === 0
        ) {
            return 'availability.not_available_partially';
        }

        if (
            this.unitFacesBlocked.has(face.id) &&
            this.unitFacesBlocked.get(face.id)!.some((blockedFace) => blockedFace.type === 'approval')
        ) {
            return 'lock.belong_to_approval_request';
        }

        if (this.rowsBeingAdded.has(face.id)) return 'loading.label';

        return 'add';
    }

    /**
     * Compute the data needed for the translation on the impacts per day column
     * @param row : CampaignFace - Face on the table
     * @param opportunity : Opportunity : The opportunity
     * @returns
     */
    getReproductionsInfoTranslation(row: Face, opportunity: Opportunity): any {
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

    getSort(value: Sort): void {
        this.sort = value;
        this.getUnitsFaces();
    }

    public hasChanges(): boolean {
        return this.rowsBeingAdded.size > 0;
    }

    isAddBtnDisabled(face: Face): boolean {
        if (!this.unitFacesAvailable.get(face.id)) return true;

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            isAfter(startOfDay(new Date()), new Date(this.opportunity!.start_date + DateFormat.START_HOUR))
        ) {
            return true;
        }

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            face.type_element === 'digital' &&
            this.unitFacesAvailable
                .get(face.id)
                ?.availability.some(
                    (availability) =>
                        availability.available_seconds <
                        face.setting!.arts_minimum_duration * face.setting!.guaranteed_reproductions
                )
        ) {
            return true;
        }

        if (
            this.formGroup.get('availability_type')?.value === 'total' &&
            face.type_element === 'static' &&
            this.unitFacesAvailable.get(face.id)?.available_percentage === 0
        ) {
            return true;
        }

        if (
            this.formGroup.get('availability_type')?.value === 'partially' &&
            this.unitFacesAvailable.get(face.id)?.available_percentage === 0
        ) {
            return true;
        }

        if (
            this.unitFacesBlocked.has(face.id) &&
            this.unitFacesBlocked.get(face.id)!.some((blockedFace) => blockedFace.type === 'approval')
        ) {
            return true;
        }

        if (this.rowsBeingAdded.has(face.id)) return true;

        return false;
    }

    onAssignFace(faces: Face[], clear = false): void {
        if (clear) this.rowsBeingAdded.clear();

        faces.forEach((face) => {
            this.rowsBeingAdded.set(face.id, face);
        });
    }

    onMediaOwnerChange(value: any): void {
        this.filters = {
            ...this.filters,
            clients: value.id,
        };

        this.selectedClient.emit(value.id);
        this.matPaginator.firstPage();
        this.getUnitsFaces();
    }

    public onCancel(): void {
        if (this.hidden) return;
        this.rowsBeingAdded.clear();
        this.cleanMap.next(false);
    }

    public onFilterSelected(value: any): void {
        const filters = {
            element_types: value.element_types,
            unit_types: value.unit_types,
            cities: value.cities,
            face_types: value.face_types,
        };

        this.filters = {
            ...this.filters,
            ...filters,
        };
        this.getUnitsFaces();
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    onPageChange(): void {
        this.getUnitsFaces();
    }

    public onRangeSelected(value: any): void {
        if (Object.values(value)[0] === null) {
            this.filters = cloneDeep(omit(this.filters, Object.keys(value)[0]));
            return;
        }

        this.matPaginator.firstPage();
        if (Object.keys(value)[0] === 'impacts_range') {
            this.filters = {
                ...this.filters,
                impacts_range: {
                    from: value.impacts_range.from * 1000,
                    to: value.impacts_range.to * 1000,
                },
            };
            this.getUnitsFaces();
            return;
        }

        if (Object.keys(value)[0] === 'reproductions_range') {
            this.filters = {
                ...this.filters,
                reproductions_range: {
                    from: Math.floor(value.reproductions_range.from),
                    to: Math.floor(value.reproductions_range.to),
                },
            };

            this.getUnitsFaces();
            return;
        }

        this.filters = {
            ...this.filters,
            ...value,
        };
        this.getUnitsFaces();
    }

    public onSave(): void {
        if (this.hidden) return;

        this.matDialog
            .open(AssignDistributionTypeComponent, {
                data: {
                    faces: Array.from(this.rowsBeingAdded.values()),
                },
                autoFocus: false,
                maxHeight: '90vh',
                maxWidth: '450px',
                width: '100%',
            })
            .afterClosed()
            .subscribe((response: NucAssignDistributionCloseValue[]) => {
                if (!response) {
                    this.loading = false;
                    return;
                }

                this.postAssignFace(response);
            });
    }

    /**
     * Adjusts the pagination based on the length of removed items.
     *
     * @param removedLength The number of items that were removed.
     */
    private adjustPagination(removedLength: number): void {
        const pageSize = this.pageSizeService.getPageSizeValue();
        const totalItems = this.facesLength - removedLength;

        if (totalItems === 0) {
            this.matPaginator.pageIndex = 0;
        } else if (this.matPaginator.pageIndex * pageSize >= totalItems) {
            this.matPaginator.pageIndex = Math.floor(totalItems / pageSize);
        }
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): void {
        if (this.loading || this.hidden || !this.opportunity) return;

        this.loading = true;

        this.filters = {
            ...this.filters,
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            assigned_nucleooh_opportunities: {
                [this.opportunity.id]: false,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            fields: [
                'id',
                'city',
                'type_face',
                'type_unit',
                'created_at',
                'client',
                'setting',
                'unit',
                'type_element',
                'distance',
                'setting',
            ],
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            clients: this.formGroup.get('client')?.value ?? this.opportunity.id,
        };

        let faces: number[] = [];
        this.opportunityFaceService
            .getUnassigned(this.filters)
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
                        this.availabilityService.getFacesFullAvailability(
                            faces,
                            this.opportunity!.start_date,
                            this.opportunity!.finish_date
                        ),
                        this.lockInfoService.getAllNucleooh({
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
                    this.showTooLargeRangeError = false;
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
                },
                error: () => {
                    this.showTooLargeRangeError = true;
                    this.loading = false;
                },
            });
    }

    public showTooLargeRangeError = false;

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
        const currentHeader = this.columnsUnassigned[7].header.label;
        if (
            attribute.toString() + '.per_day' === currentHeader ||
            attribute.toString() === FaceSaleType.SCREEN_PERCENTAGE.toString()
        ) {
            return;
        }

        let currentColumns = cloneDeep(this.columnsUnassigned);

        currentColumns = cloneDeep(set(currentColumns, '[7].header.label', attribute.toString() + '.per_day'));
        currentColumns = cloneDeep(
            set(currentColumns, '[7].header.key', 'setting.' + this.visualizationDictionary[attribute])
        );
        currentColumns = cloneDeep(set(currentColumns, '[7].hide.label', attribute.toString() + '.per_day'));
        this.columnsUnassigned = cloneDeep(currentColumns);
    }

    private postAssignFace(data: NucAssignDistributionCloseValue[]): void {
        if (data.length === 0) return;
        this.loading = true;
        let facesLength = 0;
        const body = data
            .map((value) => {
                facesLength += value.faceIds.length;
                return value.faceIds.map((faceId) => {
                    return {
                        opportunities_id: this.opportunityService.mediaOwnerRequestRlValue[value.clientId],
                        units_faces_id: faceId,
                        distribution_types_id: value.distributionTypeId,
                    };
                });
            })
            .flat();

        this.opportunityFaceService.create(body).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.opportunityFaceService.onCreate = response.data;

                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.loading = false;
                this.adjustPagination(facesLength);

                this.rowsBeingAdded.clear();
                this.getUnitsFaces();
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

    private getConfigurationSummary(): void {
        if (!this.opportunity) return;
        const params = {
            ranges: {
                start: Dates.format(new Date(this.opportunity!.start_date), DateFormat.DATE_01),
                end: Dates.format(new Date(this.opportunity!.finish_date), DateFormat.DATE_01),
            },
        };
        this.opportunityFaceService.getConfigurationSummary(params).subscribe({
            next: (response) => {
                this.limitsForRanges = {
                    price: response.data.price ?? { min: 0, max: 0 },
                    impacts: {
                        min: Math.round((response.data.impacts?.min ?? 0) / 1000),
                        max: Math.round((response.data.impacts?.max ?? 0) / 1000),
                    },
                    reproductions: {
                        min: Math.round(response.data.reproductions?.min ?? 0),
                        max: Math.round(response.data.reproductions?.max ?? 0),
                    },
                };
            },
        });
    }
}
