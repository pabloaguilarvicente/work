/* eslint-disable @typescript-eslint/prefer-for-of */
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
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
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
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    AvailabilityType,
    computeFaceAvailabilityData,
    UnitFaceAvailability,
} from '@invian/components/availability/availability-progress/availability.model';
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
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CampaignFaceSettings, FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    AssignDistributionTypeDialogComponent,
    FormArrayValueData,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/assign-distribution-type/assign-distribution-type.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { FaceSettings } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.model';
import { Face, IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { differenceInDays, isBefore, startOfDay } from 'date-fns';
import { cloneDeep, isNil, isNull, set } from 'lodash-es';
import { of, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'campaign-faces-unassigned',
    templateUrl: './unassigned.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatPaginatorModule,
        MatFormFieldModule,
        MatSelectModule,
        MatCheckboxModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
        MatStepperModule,
        FuseAlertComponent,
        InvianMediaFilesComponent,
        InvianTableComponent,
        InvianCurrenciesPipe,
        InvianCallbackPipe,
        InvianNumbersPipe,
        InvianAvailabilityProgressComponent,
        InvianUnitsMapComponent,
    ],
})
export class UnassignedComponent implements OnInit, OnChanges, OnDestroy {
    @Input() hidden = true;
    @Input() filters?: QueryParams;
    @Input() campaign!: Campaign;
    @Input() search: string | null = null;
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
        availability_type: AvailabilityType.PARTIAL,
        sale_type: FaceSaleType.REPRODUCTION,
    };

    @Output() loadData = new EventEmitter<number>();

    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    // Properties for the map view
    private onDestroy = new Subject<void>();

    /**
     * Emits an event to clean the map when the view mode is map and the user unassign a face from the assigned faces table.
     * If true, the map will be cleaned and the faces will be reloaded.
     * If false, the map will only be cleaned without reloading the faces.
     */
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

    public facesLength = 0;
    public allSelected = false;
    public serviceParamsMap: ServiceParams = {
        route: 'units/faces',
        params: {
            fields: ['id', 'unit', 'type_face', 'distance', 'type_element', 'enabled'],
            assigned_campaign: false,
            campaign_id: this.campaign?.id,
        },
    };

    /**
     * The campaign settings
     */
    public campaignSettings!: CampaignSettings;

    public infoWindowsSettings: InfoWindowData = {
        type: 'unassigned',
    };

    public loading = false;
    public rowsBeingAdded = new Map<number, Face>();

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();

    /**
     * Indicates if the component has to reload the data.
     * This occurs when the user unassign a face from the assigned faces table.
     */
    private hasToReload = false;

    public computedStatus: 'finalized' | 'published' | 'pending' = 'pending';

    protected readonly visualizationDictionary: Record<string, string> = {
        [FaceSaleType.IMPRESSION]: 'setting.impacts_per_day',
        [FaceSaleType.REPRODUCTION]: 'setting.guaranteed_reproductions',
        [FaceSaleType.PRICE]: 'setting.price',
        [FaceSaleType.SLOT]: 'slots',
    };

    protected showTooLargeRangeError = false;

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private unitFacesService: UnitFacesService,
        private availabilityService: AvailabilityService,
        private campaignService: CampaignsService,
        private campaignFacesService: CampaignsFacesService,
        private invianMessages: InvianMessagesService,
        private matDialog: MatDialog,
        public stepperService: StepperService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.campaignFacesService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.campaign_id', changes['campaign']?.currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['campaign'].currentValue.start_date,
                    end: changes['campaign'].currentValue.finish_date,
                })
            );

            this.computedStatus = this.getComputedStatus(
                changes['campaign'].currentValue.start_date,
                changes['campaign'].currentValue.finish_date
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

            if (this.unitFaces.length === 0) {
                this.getUnitsFaces();
            }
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
        this.rowsBeingAdded.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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
            set(currentColumns, `[${saleValueColumnIdx}].header.key`, this.visualizationDictionary[attribute])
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
            campaigns_id: this.campaign?.id,
        }).map((body) => this.campaignFacesService.addCampaignsUnitsFaces(body));

        sendObservablesInSequence(requests$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.campaignFacesService.onCreate = responses.map((response) => response.data);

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
     * Retrieves the unit faces with the specified query parameters.
     * @param params Optional query parameters to filter and sort the results.
     * @returns void
     */
    private getUnitsFaces(): void {
        if (this.hidden) return;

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

                    return this.availabilityService.getFacesFullAvailability(
                        faces,
                        this.campaign!.start_date,
                        this.campaign!.finish_date,
                        true
                    );
                })
            )
            .subscribe({
                next: (response) => {
                    this.showTooLargeRangeError = false;
                    if (!response) {
                        this.loading = false;
                        return;
                    }

                    const unitFacesAvailable = new Map<number, UnitFaceAvailability>();

                    faces.forEach((faceId, index) => {
                        const faceAvailabilityArr = response.data[faceId + ''] ?? [];
                        unitFacesAvailable.set(
                            Number(faceId),
                            computeFaceAvailabilityData(
                                faceAvailabilityArr,
                                this.unitFaces[index].setting!,
                                {
                                    start: this.campaign!.start_date,
                                    end: this.campaign!.finish_date,
                                },
                                this.unitFaces[index].type_element
                            )
                        );
                    });

                    this.unitFacesAvailable = unitFacesAvailable;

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
                    this.showTooLargeRangeError = true;
                },
            });
    }

    private getParams(): QueryParams {
        const defaultParams = {
            fields: [
                'id',
                'illuminated',
                'image_url',
                'type_element',
                'type_face.name',
                'type_face.id',
                'city',
                'unit',
                'type_unit.name',
                'type_unit.id',
                'description',
                'created_at',
                'setting',
                'distance',
                'type_measure',
                'enabled',
            ],
            contains: {
                fields: ['unit.name', 'unit.address'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize,
            assigned_campaign: false,
            campaign_id: this.campaign?.id,
        };

        return setParams(defaultParams, this.filters);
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

    private getComputedStatus(startDate?: string, finishDate?: string): 'finalized' | 'published' | 'pending' {
        if (!startDate || !finishDate) {
            return 'pending';
        }

        const currentDate = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const finish = new Date(finishDate + DateFormat.END_HOUR);

        if (currentDate.getTime() > finish.getTime()) {
            return 'finalized';
        }

        if (currentDate.getTime() > start.getTime() && currentDate.getTime() < finish.getTime()) {
            return 'published';
        }

        return 'pending';
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public hasChanges(): boolean {
        return this.rowsBeingAdded.size > 0;
    }

    public onCancel(): void {
        if (this.hidden) return;
        this.rowsBeingAdded.clear();
        this.cleanMap.next(false);
    }

    /**
     * Compute the data needed for the translation on the impacts per day column
     * @param row : CampaignFace - Face on the table
     * @param campaign : Campaign : The campaign
     * @returns
     */
    public getReproductionsInfoTranslation(row: Face, campaign: Campaign): any {
        const rangeDate = Duration.convertRangeToReadableTime(campaign.start_date, campaign.finish_date, 1);
        const totalImpacts = Math.round(
            row.setting!.guaranteed_reproductions *
                (differenceInDays(new Date(campaign!.finish_date), new Date(campaign!.start_date)) + 1)
        );

        return {
            reproductions: Numbers.format(row.setting!.guaranteed_reproductions),
            rangeDate,
            averageReproductions: Numbers.format(totalImpacts),
        };
    }

    public getImpactsInfoTranslation(
        row: Face,
        campaign: Campaign,
        faceAvailability: UnitFaceAvailability | null
    ): any {
        const rangeDate = Duration.convertRangeToReadableTime(campaign.start_date, campaign.finish_date, 1);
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

    public computeImpactsPerDay(row: Face, faceAvailability: UnitFaceAvailability | null): number {
        if (!row.setting || !faceAvailability || faceAvailability.availability.length === 0) return 0;

        const totalSeconds =
            row.type_element === 'digital'
                ? Math.max(...faceAvailability.availability.map((a) => a.total_seconds))
                : 86400;
        const impactsPerDay = ((row.setting?.impacts_per_day ?? 0) / 3600) * totalSeconds;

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
                    isProgrammatic: this.campaign.origin !== Origin.INVIAN,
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

    public getSort(value: Sort): void {
        this.sort = value;
        this.getUnitsFaces();
    }

    public onAssignFace(faces: Face[], clear = false): void {
        if (clear) this.rowsBeingAdded.clear();

        faces.forEach((face) => {
            this.rowsBeingAdded.set(face.id, face);
        });
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(): void {
        this.pageSizeService.setPageSize(this.matPaginator.pageSize);
        this.getUnitsFaces();
    }

    public isAddBtnDisabled(face: Face): boolean {
        if (!this.unitFacesAvailable.get(face.id)) return true;

        if (isNil(face.setting)) return true;

        if (!face.enabled) return true;

        if (
            this.faceSettings.availability_type === AvailabilityType.TOTAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return true;
        }

        if (
            face.type_element === 'static' &&
            this.unitFacesAvailable.get(face.id)?.availability_type === AvailabilityType.PARTIAL
        ) {
            return true;
        }

        if (
            this.faceSettings.availability_type === AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return true;
        }

        return false;
    }

    public getMatTooltip(face: Face): string {
        if (!this.unitFacesAvailable.get(face.id)) return 'loading';

        if (!face.enabled) return 'face.disabled';

        if (
            this.faceSettings.availability_type === AvailabilityType.TOTAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return 'availability.not_available_total';
        }

        if (
            face.type_element === 'static' &&
            this.unitFacesAvailable.get(face.id)?.availability_type === AvailabilityType.PARTIAL
        ) {
            return 'availability.static_can_not_be_partial';
        }

        if (
            this.faceSettings.availability_type === AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return (
                this.translateService.instant('availability.not_available_partially') +
                (face.type_element === 'digital' ? this.translateService.instant('schedule.check_unit_face') : '')
            );
        }

        if (this.rowsBeingAdded.has(face.id)) return 'loading.label';

        return 'add';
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
}

export function assignFacesToDistributionTypes(
    data: FormArrayValueData[],
    faces: Face[] | IFace[],
    extraParams: any
): any[] {
    const value: any[] = [];
    const facesClone = cloneDeep(faces);
    data.forEach((element: FormArrayValueData) => {
        for (let i = 0; i < element.length; i++) {
            value.push({
                distribution_types_id: element.distribution_types_id,
                units_faces_id: facesClone.pop()!.id,
                ...extraParams,
            });
        }
    });
    return value;
}
