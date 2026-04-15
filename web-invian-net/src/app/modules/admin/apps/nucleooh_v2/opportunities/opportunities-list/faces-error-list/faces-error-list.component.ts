/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnChanges, SimpleChanges, input, viewChild } from '@angular/core';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianAvailabilityProgressComponent } from '@invian/components/availability/availability-progress/availability-progress.component';
import {
    UnitFaceAvailability,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockInfoComponent } from '@invian/components/lock-info/lock-info.component';
import { LockedFaceData, groupFaceLocked } from '@invian/components/lock-info/lock-info.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { ConvertToCampaignFaceError } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/convert-to-campaign/convert-to-campaign.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { Face, IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { isArray, isNil, isObject, keyBy, values } from 'lodash-es';
import { Observable, catchError, map, of } from 'rxjs';

type resultType =
    | 'no_availability'
    | 'locked_faces'
    | 'no_permission'
    | 'faces_not_allowed'
    | 'without_time'
    | 'success';

@Component({
    selector: 'invian-faces-error-list',
    templateUrl: './faces-error-list.component.html',
    imports: [
        InvianTableComponent,
        InvianAvailabilityProgressComponent,
        TranslateModule,
        NgTemplateOutlet,
        MatTooltipModule,
        FuseAlertComponent,
        MatPaginatorModule,
        AsyncPipe,
        LockInfoComponent,
    ],
})
export class FacesErrorListComponent implements OnChanges {
    public readonly error = input.required<HttpErrorResponse>();
    public readonly startDate = input.required<string>();
    public readonly finishDate = input.required<string>();
    public readonly opportunity = input.required<Partial<Opportunity>>();

    protected datasource: ConvertToCampaignFaceError[] = [];
    protected loading = false;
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
    public unitFacesPriority = new Map<number, number>();

    protected result: resultType | null = null;
    protected errorMessage = '';
    protected facesIds: number[] = [];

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
            header: { key: 'locked', label: 'lock.label' },
            cell: 'locked',
            type: 'template',
            sortable: false,
            hide: { label: 'lock.label', visible: true },
        },
        {
            header: { key: 'priority', label: 'priority.label' },
            cell: 'priority',
            type: 'template',
            sortable: false,
            hide: { label: 'priority.label', visible: true },
        },
    ];

    public paginator = viewChild<MatPaginator>(MatPaginator);

    /**
     * Constructor
     */
    constructor(
        private availabilityService: AvailabilityService,
        private lockInfoService: LockInfoV2Service,
        private facesService: UnitFacesService,
        public pageSizeService: PageSizeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['error']) {
            if (this.error().status === 406) {
                this.handleError406(this.error());
            }
        }
    }

    public onPageChange(): void {
        if (!this.paginator()) return;

        const slice = this.facesIds.slice(
            this.paginator()!.pageIndex * this.paginator()!.pageSize,
            (this.paginator()!.pageIndex + 1) * this.paginator()!.pageSize
        );

        this.initFaces(slice);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleError406(error: HttpErrorResponse): void {
        // If the error does not contain data, we assume no permission
        if (isNil(error?.error?.data)) {
            this.result = 'no_permission';
            this.errorMessage = error.error?.message || error.message;
            return;
        }

        // If the error contains data, we check for specific cases
        if (isObject(error.error.data) && error.error.data.error === 'faces_without_priority') {
            this.result = 'locked_faces';

            if (error.error.data.units_faces.length === 0) return;

            this.facesIds = error.error.data.units_faces;

            // Ensure the paginator is initialized
            setTimeout(() => {
                this.onPageChange();
            });

            return;
        }

        if (isObject(error.error.data) && error.error.data.error === 'faces_not_allowed') {
            this.result = 'faces_not_allowed';

            if (error.error.data.units_faces.length === 0) return;

            this.facesIds = error.error.data.units_faces;

            // Ensure the paginator is initialized
            setTimeout(() => {
                this.onPageChange();
            });

            return;
        }

        if (isObject(error.error.data) && error.error.data.error === 'playlist_generation') {
            this.result = 'without_time';

            if (error.error.data.units_faces.length === 0) return;

            this.facesIds = error.error.data.units_faces;

            // Ensure the paginator is initialized
            setTimeout(() => {
                this.onPageChange();
            });
        }

        if (isArray(error.error.data)) {
            this.result = 'no_availability';

            const unavailabilityErrors = (error.error.data as ConvertToCampaignFaceError[]).filter(
                (item) => item.error === 'unavailability'
            );

            if (unavailabilityErrors.length === 0) return;

            this.initTableData(unavailabilityErrors);
            return;
        }
    }

    private initFaces(facesIds: number[]): void {
        this.loading = true;

        const params = { ids: facesIds };
        this.facesService.getUnitFaces(params).subscribe({
            next: (faces) => {
                this.getDatasource(faces.data).subscribe((response) => {
                    this.datasource = faces.data.map((face) => {
                        return {
                            face: {
                                address: face.address,
                                description: face.description,
                                id: face.id,
                                image_url: face.image_url,
                                type: face.type_face,
                                measure: face.type_measure,
                                type_element: face.type_element,
                                setting: face.setting,
                            },
                            unit: {
                                ...face.unit,
                                type: face.type_unit,
                            },
                            city: face.city,
                            error: 'faces_without_priority',
                            message: '',
                            dates: [],
                        };
                    }) as any[];

                    if (response.availability) {
                        this.unitFacesAvailable = response.availability;
                    }

                    if (response.locked) {
                        this.unitFacesBlocked = response.locked;
                    }

                    if (response.priority) {
                        this.unitFacesPriority = response.priority;
                    }

                    this.loading = false;
                });
            },
        });
    }

    private initTableData(data: ConvertToCampaignFaceError[]): void {
        this.loading = true;

        const filtered = values(keyBy(data, (item) => item.face.id));

        this.getDatasource(filtered.map((a) => a.face)).subscribe((response) => {
            this.datasource = filtered;

            if (response.availability) {
                this.unitFacesAvailable = response.availability;
            }

            if (response.locked) {
                this.unitFacesBlocked = response.locked;
            }

            this.loading = false;
        });
    }

    private getDatasource(faces: (IFace | Face)[]): Observable<{
        availability?: Map<number, UnitFaceAvailability>;
        locked?: Map<number, LockedFaceData[]>;
        priority?: Map<number, number>;
    }> {
        const faceIds = faces.map((item) => item.id);

        return sendObservablesInSequence([
            // Get the availability of the faces
            this.availabilityService
                .getFacesFullAvailability(faceIds, this.startDate(), this.finishDate(), true)
                .pipe(catchError(() => of(null))),
            // Get the locked faces
            this.lockInfoService.getAll({
                faces: faceIds,
                ranges: {
                    start: this.startDate(),
                    end: this.finishDate(),
                },
                sort: { day: SortDirection.ASC },
                paginate: false,
            }),
        ]).pipe(
            map((response) => {
                // Handling face availability data
                const unitFacesAvailable = new Map<number, UnitFaceAvailability>();

                faces.forEach((face) => {
                    const faceAvailabilityArr = response[0]?.data[face.id] ?? [];
                    unitFacesAvailable.set(
                        Number(face.id),
                        computeFaceAvailabilityData(
                            faceAvailabilityArr,
                            face.setting!,
                            {
                                start: this.startDate(),
                                end: this.finishDate(),
                            },
                            face.type_element
                        )
                    );
                });

                // Handling locked faces data
                const unitFacesBlocked = groupFaceLocked(faceIds, response[1]?.data ?? []);
                const priorities = new Map<number, number>();

                for (const [key, value] of unitFacesBlocked.entries()) {
                    const sorted = value.sort((a, b) => {
                        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                    });

                    const thisOpportunity = sorted.findIndex((item) => item.opportunity.id === this.opportunity().id);
                    if (thisOpportunity !== -1) {
                        priorities.set(Number(key), thisOpportunity + 1);
                    } else {
                        priorities.set(Number(key), sorted.length + 1);
                    }
                }

                return {
                    availability: unitFacesAvailable,
                    locked: unitFacesBlocked,
                    priority: priorities,
                };
            })
        );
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
}
