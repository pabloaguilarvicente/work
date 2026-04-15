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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    AvailabilityType,
    FaceAvailability,
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { FaceLocked } from '@invian/components/lock-info/lock-info.model';
import { LockInfoService } from '@invian/components/lock-info/lock-info.service';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestsFacesService } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/requests-faces.service';
import { Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { CampaignFaceSettings } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { differenceInDays } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { Subject, forkJoin, of, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-faces-unassigned',
    templateUrl: 'unassigned.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        NgTemplateOutlet,
        MatPaginatorModule,
        MatTooltipModule,
        MatIconModule,
        MatCheckboxModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianMediaFilesComponent,
        InvianTableComponent,
        InvianUnitsMapComponent,
        InvianAvailabilityProgressComponent,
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

    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
        availability_type: AvailabilityType.TOTAL,
    };
    @Input() filters?: QueryParams;
    @Input() hidden = true;
    @Input() request!: Request;
    @Input() search: string | null = null;
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
    @Output() loadData = new EventEmitter<number>();
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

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
            header: { key: 'suggested_duration', label: 'reproductions.total' },
            cell: 'suggested_duration',
            type: 'template',
            sortable: false,
            hide: { label: 'reproductions.total', visible: true },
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
    public facesLength = 0;
    public infoWindowsSettings: InfoWindowData = {
        type: 'unassigned',
        rangeDatesAvailability: {
            start: this.request?.start_date,
            end: this.request?.finish_date,
        },
        showLock: true,
        useDeprecatedLockService: true,
    };
    loading = false;
    public rowsBeingAdded = new Set<number>();
    public serviceParamsMap: ServiceParams = {
        route: 'units/faces',
        params: {
            fields: ['id', 'unit', 'type_face', 'distance'],
            not_assigned_to_request: this.request?.id,
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();
    public unitFacesBlocked = new Map<number, FaceLocked[]>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private unitFacesService: UnitFacesService,
        private requestService: RequestsService,
        private invianMessages: InvianMessagesService,
        private availabilityService: AvailabilityService,
        private requestFaceService: RequestsFacesService,
        private lockInfoService: LockInfoService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['request']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.not_assigned_to_request', changes['request'].currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['request'].currentValue.start_date,
                    end: changes['request'].currentValue.finish_date,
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

        if (changes['filters']?.currentValue || changes['search']) {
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
    }

    isAddBtnDisabled(row: Face): boolean {
        if (!this.unitFacesAvailable.get(row.id)) return true;
        if (
            this.faceSettings.availability_type === 'total' &&
            this.unitFacesAvailable.get(row.id)?.available_percentage !== 100
        ) {
            return true;
        }
        if (
            this.faceSettings.availability_type === 'partially' &&
            this.unitFacesAvailable.get(row.id)?.available_percentage === 0
        ) {
            return true;
        }
        if (this.rowsBeingAdded.has(row.id)) return true;
        if (this.unitFacesBlocked.has(row.id) && this.unitFacesBlocked.get(row.id)![0]?.type === 'approval') {
            return true;
        }

        return false;
    }

    getMatTooltip(row: Face): string {
        if (!this.unitFacesAvailable.get(row.id)) return 'loading.label';
        if (
            this.faceSettings.availability_type === 'total' &&
            this.unitFacesAvailable.get(row.id)?.available_percentage !== 100
        ) {
            return 'availability.not_available_total';
        }
        if (
            this.faceSettings.availability_type === 'partially' &&
            this.unitFacesAvailable.get(row.id)?.available_percentage === 0
        ) {
            return 'availability.not_available_partially';
        }
        if (this.rowsBeingAdded.has(row.id)) return 'loading.label';
        if (this.unitFacesBlocked.has(row.id) && this.unitFacesBlocked.get(row.id)![0]?.type === 'approval') {
            return 'lock.belong_to_approval_request';
        }

        return 'add';
    }

    ngOnInit(): void {
        this.requestService.facesUnassign$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });

        this.requestFaceService.onSave$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;

            this.postAssignFace(Array.from(this.rowsBeingAdded.values()));
        });

        this.requestFaceService.onCancel$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.rowsBeingAdded.clear();
            this.cleanMap.next(false);
        });
    }

    ngOnDestroy(): void {
        this.rowsBeingAdded.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public getSort(value: Sort): void {
        this.sort = value;
        this.getUnitsFaces();
    }

    public getTranslationObject(row: Face, request: Request): any {
        const rangeDate = Duration.convertRangeToReadableTime(request.start_date, request.finish_date, 1);

        return {
            reproductions: row.setting?.guaranteed_reproductions,
            rangeDate,
            averageReproductions:
                row.setting!.guaranteed_reproductions *
                (differenceInDays(new Date(request!.finish_date), new Date(request!.start_date)) + 1),
        };
    }

    public onAssignFace(faces: Face[], clear = false): void {
        if (clear) this.rowsBeingAdded.clear();

        faces.forEach((face) => {
            this.rowsBeingAdded.add(face.id);
        });
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(): void {
        this.getUnitsFaces();
    }

    public postAssignFace(faceIds: number[]): void {
        if (faceIds.length === 0) return;

        const requests$ = faceIds.map((id: number) => {
            return this.requestService.assignRequestsFaces({
                requests_id: this.request?.id,
                units_faces_id: id,
            });
        });

        forkJoin(requests$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.loading = false;

                this.requestService.facesAssignNext = responses.map((response) => response.data);

                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }

                if (this.isOnLastPageWithOnlyOneItem(this.facesLength)) {
                    this.matPaginator.previousPage();
                }
                this.rowsBeingAdded.clear();
                this.getUnitsFaces();
            },
            error: () => {
                this.loading = false;

                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.rowsBeingAdded.clear();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): void {
        if (this.loading || this.hidden) return;

        this.loading = true;

        this.filters = {
            ...this.filters,
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            assigned_nucleooh_requests: {
                [this.request.id]: false,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        let faces: number[] = [];
        this.unitFacesService
            .getUnitFaces(this.filters)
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

                    return sendObservablesInSequence([
                        this.availabilityService.getFacesFullAvailability(
                            faces,
                            this.request!.start_date,
                            this.request!.finish_date
                        ),
                        this.lockInfoService.getBlockedFaces({
                            faces: faces,
                            ranges: {
                                start: this.request!.start_date,
                                end: this.request!.finish_date,
                            },
                            sort: {
                                day: SortDirection.ASC,
                            },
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

                    const [availability] = response as [
                        ResponseI<Record<string, FaceAvailability[]>>,
                        ResponseI<FaceLocked[]>,
                    ];

                    if (availability) {
                        this.handleFacesAvailability(availability, faces);
                    }

                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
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
                        start: this.request!.start_date,
                        end: this.request!.finish_date,
                    },
                    this.unitFaces[index].type_element
                )
            );
        });

        this.unitFacesAvailable = unitFacesAvailable;
    }

    /**
     * Determines if the list is on the last page and has only one item
     * It is used to avoid showing 0 elements after the reload. The list should
     * fetch the previous page if this is true
     * @param itemsLength : number - length of the items in the list
     * @returns boolean
     */
    private isOnLastPageWithOnlyOneItem(itemsLength: number): boolean {
        if (this.matPaginator.pageIndex === 0) {
            return false;
        }

        const pageSize = this.pageSizeService.getPageSizeValue();
        const almostLastPage = Math.floor(itemsLength / pageSize);

        return this.matPaginator.pageIndex === almostLastPage && almostLastPage * pageSize === itemsLength - 1;
    }
}
