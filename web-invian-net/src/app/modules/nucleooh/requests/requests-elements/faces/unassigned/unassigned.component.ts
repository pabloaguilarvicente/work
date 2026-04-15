/* eslint-disable no-constant-binary-expression */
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
import { CampaignFaceSettings } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohFacesService } from '@modules/nucleooh/requests/requests-elements/faces/nucleooh-faces.service';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, forkJoin, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-requests-faces-unassigned',
    templateUrl: './unassigned.component.html',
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
export class UnassignedComponent implements OnInit, OnChanges, OnDestroy {
    // Properties for the map view
    private onDestroy = new Subject<void>();

    @Input() hidden = true;
    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
    };
    @Input() filters!: QueryParams;
    @Input() request!: NucleoohRequest;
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
            sortable: false,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: false,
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
            sortable: false,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: false,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];

    public facesLength = 0;
    public serviceParamsMap: ServiceParams = {
        route: 'nucleooh/advertisers/units/faces',
        params: {
            fields: ['id', 'unit', 'type_face', 'distance', 'client'],
            assigned_nucleooh_requests: {
                [this.request?.id]: false,
            },
        },
    };

    public infoWindowsSettings: InfoWindowData = {
        showAvailability: false,
        type: 'unassigned',
        readonly: false,
    };
    public loading = false;
    public rowsBeingAdded = new Map<number, Face>();

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];

    /**
     * Indicates if the component has to reload the data.
     * This occurs when the user unassign a face from the assigned faces table.
     */
    private hasToReload = false;

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private requestService: NucleoohRequestsService,
        private invianMessages: InvianMessagesService,
        private requestFaceService: NucleoohFacesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['request']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.assigned_nucleooh_requests', {
                    [this.currentRequestId]: false,
                })
            );

            this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
                if (settings.mode === 'create' && this.columnsUnassigned.length === 6) {
                    this.columnsUnassigned.splice(this.columnsUnassigned.length - 1, 0, {
                        header: { key: 'client.name', label: 'media_owner.label' },
                        cell: 'client.name',
                        type: 'text',
                        sortable: false,
                        hide: { label: 'media_owner.label', visible: true },
                    });

                    this.columnsUnassigned = cloneDeep(this.columnsUnassigned);
                }
            });

            this.getUnitsFaces();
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
            this.getUnitsFaces();
        }

        if (changes['hidden']?.currentValue === false && this.hasToReload) {
            this.hasToReload = false;
            this.getUnitsFaces();
        }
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
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onAssignFace(faces: Face[], clear = false): void {
        if (clear) this.rowsBeingAdded.clear();

        faces.forEach((face) => {
            this.rowsBeingAdded.set(face.id, face);
        });
    }

    public postAssignFace(faces: Face[]): void {
        if (faces.length === 0) return;

        const requests$ = faces.map((face: Face) => {
            return this.requestService.assignRequestsFaces({
                requests_id: this.requestService.multipleRequestValue[face.client!.id] ?? this.request.id,
                units_faces_id: face.id,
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

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(): void {
        this.getUnitsFaces();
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
        if (this.loading) return;
        this.loading = true;

        let assignedNucleoohRequests: Record<number, false> = {};
        let clients: number[] = [];

        if (this.filters['assigned_nucleooh_requests']) {
            assignedNucleoohRequests = this.filters['assigned_nucleooh_requests'];
            clients = this.filters['clients'];
        } else {
            if (this.requestService.getMultipleRequestValue().length === 0) {
                assignedNucleoohRequests = {
                    [this.request.id]: false,
                };

                clients = [this.request.client.id];
            } else {
                this.requestService.getMultipleRequestValue().forEach((requestId) => {
                    assignedNucleoohRequests[requestId] = false;
                });

                clients = this.requestService.getMultipleMediaOwners();
            }
        }

        this.filters = {
            ...this.filters,
            assigned_nucleooh_requests: assignedNucleoohRequests,
            clients: clients,
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        this.requestService.getUnassignedRequestsFaces(this.filters).subscribe({
            next: (response) => {
                this.unitFaces = response.data;

                const total = response.meta?.total ?? response.data.length;

                this.loadData.emit(total);
                this.facesLength = total;
                this.loading = false;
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

    get currentRequestId(): number {
        if (!this.filters['assigned_nucleooh_requests']) {
            return this.request.id;
        }

        return Number(Object.keys(this.filters['assigned_nucleooh_requests'])[0]) ?? this.request.id;
    }
}
