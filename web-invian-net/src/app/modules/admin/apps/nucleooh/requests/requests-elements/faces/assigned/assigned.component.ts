/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { FaceLocked, FaceLockedInput } from '@invian/components/lock-info/lock-info.model';
import { LockInfoService } from '@invian/components/lock-info/lock-info.service';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestsFacesService } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/requests-faces.service';
import { Request, RequestFace, RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { CampaignFaceSettings } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { differenceInDays } from 'date-fns';
import { cloneDeep, concat, debounce, dropRight, set } from 'lodash-es';
import { Observable, Subject, forkJoin, of, switchMap, take, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-faces-assigned',
    templateUrl: 'assigned.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        NgTemplateOutlet,
        MatIconModule,
        TranslateModule,
        MatPaginatorModule,
        MatTooltipModule,
        MatCheckboxModule,
        InvianCallbackPipe,
        InvianTableComponent,
        InvianUnitsMapComponent,
        InvianAvailabilityProgressComponent,
        InvianMediaFilesComponent,
    ],
})
export class AssignedComponent implements OnInit, OnChanges, OnDestroy {
    private getUnitsFacesDebounce = debounce(this.getUnitsFaces, 400, {
        leading: false,
        trailing: true,
    });
    private onDestroy = new Subject<void>();

    /**
     * Set of faces to unassign. Used to send these faces to distribution tab
     */
    private unassignedFaces = new Set<number>();

    @Input() action = new Subject<'save' | 'cancel' | 'reload'>();
    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
    };
    @Input() hidden = false;
    @Input() request!: Request;
    @Input() search: string | null = null;
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    requestSettings!: RequestSettings;

    public assignedColumns: Columns[] = [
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
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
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
            header: { key: 'suggested_duration', label: 'reproductions.per_day' },
            cell: 'suggested_duration',
            type: 'template',
            sortable: false,
            hide: { label: 'reproductions.per_day', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];
    // Map properties
    public cleanMap = new Subject<boolean>();

    public requestFacesBeingUnassigned: Set<number> = new Set<number>();
    public filteredRequestsFaces: RequestFace[] = [];
    public formatterToFace = (data: RequestFace) => {
        return {
            type_face: data.face.type,
            id: data.face.id,
            unit: data.unit,
            assignmentId: data.id,
        };
    };
    infoWindowsSettings: InfoWindowData = {
        type: 'assigned',
        rangeDatesAvailability: {
            start: this.request?.start_date,
            end: this.request?.finish_date,
        },

        useDeprecatedLockService: true,
    };
    // General properties
    public loading = false;
    public requestFace: RequestFace[] = [];
    serviceParamsMap: ServiceParams = {
        route: 'nucleooh/requests/faces',
        params: {
            requests: this.request?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'face.created_at', 'distance'],
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFacesAvailable = new Map<number, UnitFaceAvailability>();
    public unitFacesBlocked = new Map<number, FaceLocked[]>();
    public facesChangingLockStatus: Map<number, boolean> = new Map<number, boolean>();

    constructor(
        public pageSizeService: PageSizeService,
        private requestService: RequestsService,
        private availabilityService: AvailabilityService,
        private invianMessages: InvianMessagesService,
        private requestFaceService: RequestsFacesService,
        private lockInfoService: LockInfoService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['request']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.requests', changes['request'].currentValue.id)
            );

            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'rangeDatesAvailability', {
                    start: changes['request'].currentValue.start_date,
                    end: changes['request'].currentValue.finish_date,
                })
            );

            this.requestService.assignedFacesValue$.pipe(take(1)).subscribe((faces) => {
                if (faces) {
                    this.requestFace = faces;
                    this.onPageChange();
                    this.loading = false;
                    this.requestService.setRequestSettingsByKey('fullfilled.faces', faces.length);
                } else if (!this.hidden) {
                    this.getUnitsFaces();
                }
            });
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
            this.requestFacesBeingUnassigned.clear();
            this.unassignedFaces.clear();
            this.cleanMap.next(false);
        }

        if (changes['faceSettings']?.currentValue) {
            // 6 is the current length of columns, modify if more columns are added

            if (changes['faceSettings']?.currentValue.editable === false && this.assignedColumns.length === 8) {
                this.assignedColumns = dropRight(cloneDeep(this.assignedColumns));
            } else if (changes['faceSettings']?.currentValue.editable === true && this.assignedColumns.length === 7) {
                this.assignedColumns = cloneDeep(
                    concat(this.assignedColumns, {
                        header: { key: 'delete_option', label: '' },
                        cell: 'id',
                        type: 'template',
                        sortable: false,
                        hide: { label: 'delete', visible: true },
                    })
                );
            }
        }
    }

    ngOnInit(): void {
        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.requestSettings = settings;
        });

        this.requestFaceService.onSave$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;

            forkJoin([
                this.onUnassignFace(Array.from(this.requestFacesBeingUnassigned.values())),
                this.onSaveLockStatusChange(this.facesChangingLockStatus),
            ]).subscribe({
                next: () => {
                    this.getUnitsFaces();
                    this.loading = false;
                },
            });
        });

        this.requestFaceService.onCancel$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.requestFacesBeingUnassigned.clear();
            this.unassignedFaces.clear();
            this.cleanMap.next(false);
            this.facesChangingLockStatus.clear();
        });

        this.requestFaceService.onReloadAssignedFaces$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getUnitsFaces();
        });
    }

    ngOnDestroy(): void {
        this.requestFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    onSaveLockStatusChange(map: Map<number, boolean>): Observable<any> {
        if (map.size === 0) return of(false);

        const bodiesToLock: FaceLockedInput[] = [];
        const requests$: Observable<any>[] = [];

        Array.from(map.entries()).forEach(([faceId, lock]) => {
            if (lock) {
                bodiesToLock.push({ units_faces_id: faceId, requests_id: this.request.id });
            } else {
                requests$.push(
                    this.lockInfoService.unlockFace({
                        units_faces_id: faceId,
                        requests_id: this.request.id,
                    })
                );
            }
            this.unitFacesBlocked.delete(faceId);
        });

        if (bodiesToLock.length > 0) {
            requests$.push(this.lockInfoService.lockFace(bodiesToLock));
        }

        return sendObservablesInSequence(requests$).pipe(
            switchMap((responses) => {
                this.requestFaceService.changeFacesLockStatus();
                this.facesChangingLockStatus.clear();

                if (responses.some((response) => response.error)) {
                    this.invianMessages.error(responses.find((response) => response.error)!.message);

                    return of(false);
                }

                this.invianMessages.success(responses[0].message);

                return of(true);
            })
        );
    }

    onChangeLockStatus(lock: boolean, row: RequestFace): void {
        //If the status is the same, remove it from facesBeingBlocked

        const isAlreadyBlocked = this.unitFacesBlocked.get(row.face.id)!.length > 0;

        if (isAlreadyBlocked && !lock) {
            this.facesChangingLockStatus.set(row.face.id, false);
            return;
        }

        if (!isAlreadyBlocked && lock) {
            this.facesChangingLockStatus.set(row.face.id, true);
            return;
        }

        this.facesChangingLockStatus.delete(row.face.id);
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Get tooltip for the row
     * @param row : RequestFace - The face to get the translation object
     * @param request : Request - The request to get the translation object
     * @returns
     */
    getTranslationObject(row: RequestFace, request: Request): any {
        const rangeDate = Duration.convertRangeToReadableTime(request.start_date, request.finish_date, 1);

        return {
            reproductions: row?.guaranteed_reproductions,
            rangeDate,
            averageReproductions:
                row.guaranteed_reproductions *
                (differenceInDays(new Date(request!.finish_date), new Date(request!.start_date)) + 1),
        };
    }

    /**
     * Add every face selected on the map to the unassigned faces set
     * @param event : Face[] - The faces selected on the map
     */
    onMapSelectedFaces(event: Face[]): void {
        this.requestFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        event.forEach((face) => {
            this.requestFacesBeingUnassigned.add(face.assignmentId!);
            this.unassignedFaces.add(face.id);
        });
    }

    /**
     * Handle the unassign face event from the map
     * @param faces : CampaignFace[] - The selected faces
     */
    onSelectedFaces(faces: RequestFace[]): void {
        faces.forEach((face) => {
            this.requestFacesBeingUnassigned.add(face.id!);
            this.unassignedFaces.add(face.face.id);
        });
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredRequestsFaces = this.requestFace.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );

        this.getFacesBlocked(this.filteredRequestsFaces.map((face) => face.face.id));
        this.getFacesDisponibility(this.filteredRequestsFaces.map((face) => face.face.id));
    }

    private getFacesBlocked(faces: number[]): void {
        if (faces.length === 0) return;
        this.lockInfoService
            .getBlockedFaces({
                faces: faces,
                ranges: {
                    start: this.request!.start_date,
                    end: this.request!.finish_date,
                },
                sort: {
                    day: SortDirection.ASC,
                },
            })
            .subscribe({
                next: (response) => {
                    if (!response) {
                        this.loading = false;
                        return;
                    }
                },
            });
    }

    /**
     * Handle unassigment of faces
     * @param ids : number[] - The ids of the faces to unassign
     */
    public onUnassignFace(ids: number[]): Observable<boolean> {
        if (ids.length === 0) return of(false);

        const requests$ = ids.map((id: number) => {
            return this.requestService.deleteRequestFaces(id);
        });

        return sendObservablesInSequence(requests$).pipe(
            switchMap((responses) => {
                this.invianMessages.success(responses[0].message);

                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }

                this.requestFacesBeingUnassigned.clear();
                this.requestService.facesUnassignNext = Array.from(this.unassignedFaces.values());

                this.unassignedFaces.clear();

                if (this.isOnLastPageWithOnlyOneItem(this.requestFace.length)) {
                    this.matPaginator.previousPage();
                }

                return of(true);
            })
        );
    }

    /**
     * Get the availability of showed faces
     * @param faces : number[] - The faces to get the availability
     */
    private getFacesDisponibility(faces: number[]): void {
        if (faces.length === 0) return;

        this.loading = true;

        this.availabilityService
            .getFacesFullAvailability(faces, this.request.start_date, this.request.finish_date)
            .subscribe({
                next: (response) => {
                    if (!response) {
                        this.loading = false;
                        return;
                    }

                    const unitFacesAvailable = new Map<number, UnitFaceAvailability>();

                    faces.forEach((faceId, index) => {
                        const faceAvailabilityArr = response.data[faceId] ?? [];
                        unitFacesAvailable.set(
                            Number(faceId),
                            computeFaceAvailabilityData(
                                faceAvailabilityArr,
                                this.requestFace[index].face.setting!,
                                {
                                    start: this.request!.start_date,
                                    end: this.request!.finish_date,
                                },
                                this.requestFace[index].face.type_element
                            )
                        );

                        this.unitFacesAvailable = unitFacesAvailable;
                        this.loading = false;
                    });
                },
            });
    }

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(): void {
        if (this.loading) return;

        this.loading = true;

        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'impacts_per_day', 'guaranteed_reproductions'],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            requests: this.request.id,
            paginate: false,
        };

        this.requestService.getRequestsFaces(params).subscribe({
            next: (response) => {
                this.requestService.assignedFacesNext = response.data;

                this.requestFace = response.data;
                this.onPageChange();
                this.loading = false;

                this.requestService.setRequestSettingsByKey('fullfilled.faces', response.data.length);
            },
        });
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
