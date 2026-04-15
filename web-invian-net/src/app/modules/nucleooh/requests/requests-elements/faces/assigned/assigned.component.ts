import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { CampaignFaceSettings } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohFacesService } from '@modules/nucleooh/requests/requests-elements/faces/nucleooh-faces.service';
import { NucleoohRequest, RequestFace } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, concat, debounce, dropRight, set } from 'lodash-es';
import { Subject, forkJoin, take, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-requests-faces-assigned',
    templateUrl: './assigned.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        NgTemplateOutlet,
        MatPaginatorModule,
        MatCheckboxModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUnitsMapComponent,
    ],
})
export class AssignedComponent implements OnInit, OnChanges, OnDestroy {
    private getUnitsFacesDebounce = debounce(this.getUnitsFaces, 400, {
        leading: false,
        trailing: true,
    });
    private initialColumnsLength = 6;
    private onDestroy = new Subject<void>();
    /**
     * Set of faces to unassign. Used to send these faces to distribution tab
     */
    private unassignedFaces = new Set<number>();

    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
    };
    @Input() hidden = false;
    @Input() request!: NucleoohRequest;
    @Input() search: string | null = null;
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public assignedColumns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: false,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: false,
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
            sortable: false,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
            type: 'text',
            sortable: false,
            hide: { label: 'city.label', visible: true },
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
        showAvailability: false,
        type: 'assigned',
    };
    // General properties
    public loading = false;
    public requestFace: RequestFace[] = [];
    public requestFacesBeingUnassigned: Set<number> = new Set<number>();
    requestSettings!: RequestSettings;
    serviceParamsMap: ServiceParams = {
        route: 'nucleooh/advertisers/requests/faces',
        params: {
            requests: this.request?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'distance', 'face.client'],
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    constructor(
        public pageSizeService: PageSizeService,
        private requestService: NucleoohRequestsService,
        private invianMessages: InvianMessagesService,
        private requestFaceService: NucleoohFacesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['request']?.currentValue) {
            this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
                this.requestSettings = settings;

                if (this.requestSettings.mode === 'create' && this.assignedColumns.length === 6) {
                    this.assignedColumns.splice(this.assignedColumns.length - 1, 0, {
                        header: { key: 'client.name', label: 'media_owner.label' },
                        cell: 'client.name',
                        type: 'text',
                        sortable: false,
                        hide: { label: 'media_owner.label', visible: true },
                    });

                    this.assignedColumns = cloneDeep(this.assignedColumns);
                    this.initialColumnsLength += 1;
                }
            });

            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.requests', changes['request'].currentValue.id)
            );

            this.requestService.assignedFacesValue$.pipe(take(1)).subscribe((faces) => {
                if (faces) {
                    this.requestFace = faces;
                    this.onPageChange();
                    this.loading = false;
                    this.requestService.setRequestSettingsByKey('fullfilled.faces', faces.length);
                } else if (!this.hidden) {
                    this.getUnitsFaces(true);
                }
            });
        }

        if (changes['search'] && !changes['search'].firstChange && !this.hidden) {
            this.matPaginator.firstPage();
            this.getUnitsFacesDebounce(false);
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
            this.infoWindowsSettings = cloneDeep(
                set(this.infoWindowsSettings, 'readonly', !changes['faceSettings']?.currentValue.editable)
            );
            if (
                changes['faceSettings']?.currentValue.editable === false &&
                this.assignedColumns.length === this.initialColumnsLength
            ) {
                this.assignedColumns = dropRight(cloneDeep(this.assignedColumns));
            } else if (
                changes['faceSettings']?.currentValue.editable === true &&
                this.assignedColumns.length === this.initialColumnsLength - 1
            ) {
                this.assignedColumns = cloneDeep(
                    concat(this.assignedColumns, {
                        header: { key: 'delete_option', label: '' },
                        cell: 'id',
                        type: 'template',
                        sortable: false,
                        hide: { label: 'add', visible: true },
                    })
                );
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.requestSettings = settings;
        });

        this.requestFaceService.onSave$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.onUnassignFace(Array.from(this.requestFacesBeingUnassigned.values()));
        });

        this.requestFaceService.onCancel$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.requestFacesBeingUnassigned.clear();
            this.unassignedFaces.clear();
            this.cleanMap.next(false);
        });

        this.requestFaceService.onReloadAssignedFaces$.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.getUnitsFaces(value);
        });
    }

    ngOnDestroy(): void {
        this.requestFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Unassign a face
     * @param requestFaceId : number - The id of the face to unassign
     */
    public onDelete(requestFaceId: number): void {
        this.onUnassignFace([requestFaceId]);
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
    }

    /**
     * Add every face selected on the map to the unassigned faces set
     * @param event : Face[] - The faces selected on the map
     */
    public onMapSelectedFaces(event: Face[]): void {
        this.requestFacesBeingUnassigned.clear();
        this.unassignedFaces.clear();
        event.forEach((face) => {
            this.requestFacesBeingUnassigned.add(face.assignmentId!);
            this.unassignedFaces.add(face.id);
        });
    }

    /**
     * Handle the unassign face event from the map
     * @param faces : RequestFace[] - The selected faces
     */
    public onSelectedFaces(faces: RequestFace[]): void {
        faces.forEach((face) => {
            this.requestFacesBeingUnassigned.add(face.id!);
            this.unassignedFaces.add(face.face.id);
        });
    }

    /**
     * Handle unassigment of faces
     * @param ids : number[] - The ids of the faces to unassign
     */
    public onUnassignFace(ids: number[]): void {
        if (ids.length === 0) return;

        const requests$ = ids.map((id: number) => {
            return this.requestService.deleteRequestFaces(id);
        });

        forkJoin(requests$).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.loading = false;
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.requestFacesBeingUnassigned.clear();

                this.requestService.facesUnassignNext = Array.from(this.unassignedFaces.values());

                this.unassignedFaces.clear();

                if (this.isOnLastPageWithOnlyOneItem(this.requestFace.length)) {
                    this.matPaginator.previousPage();
                }

                this.getUnitsFaces(false);
            },
            error: () => {
                if (this.viewMode === 'map') {
                    this.cleanMap.next(true);
                }
                this.requestFacesBeingUnassigned.clear();
                this.unassignedFaces.clear();
                this.loading = false;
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
    private getUnitsFaces(loadDistribution = false): void {
        if (this.loading) return;

        this.loading = true;

        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'impacts_per_day', 'guaranteed_reproductions', 'client'],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            requests:
                this.requestSettings.mode === 'create'
                    ? this.requestService.getMultipleRequestValue()
                    : this.request.id,
            paginate: false,
        };

        this.requestService.getRequestsFaces(params).subscribe({
            next: (response) => {
                if (loadDistribution || !this.requestSettings.fullfilled.distribution) {
                    this.requestService.assignedFacesNext = response.data;
                }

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
