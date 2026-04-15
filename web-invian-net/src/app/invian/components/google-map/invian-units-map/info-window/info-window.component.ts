/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
    AvailabilityType,
    computeFaceAvailabilityData,
} from '@invian/components/availability/availability-progress/availability.model';
import { MapSelectedFacesService } from '@invian/components/google-map/invian-units-map/map-selected-faces.service';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockInfoComponent } from '@invian/components/lock-info/lock-info.component';
import { LockedFaceData, groupFaceLocked } from '@invian/components/lock-info/lock-info.model';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { Face, FaceAvailability } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { Dictionary } from 'lodash';
import { isNull } from 'lodash-es';
import { Observable, Subject, of, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-units-map-info-window',
    templateUrl: './info-window.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatCheckboxModule,
        MatTooltipModule,
        TranslateModule,
        LockInfoComponent,
    ],
})
export class InfoWindowComponent implements OnInit, OnDestroy {
    public faces!: Face[];
    public type!: 'assigned' | 'unassigned';
    public readonly = false;
    public startDate = '';
    public endDate = '';
    public showAvailability = true;
    public showLock = false;
    public id?: number;

    public availabilityType: AvailabilityType = AvailabilityType.PARTIAL;

    protected selectedFaces = new Set<number>();
    protected onDestroy = new Subject<void>();
    protected unitFacesAvailable = new Map<number, any>();
    protected unitFacesBlocked = new Map<number, LockedFaceData[]>();

    protected loading = false;

    @Output() changeLockStatus = new EventEmitter<Record<number, boolean>>();

    constructor(
        private mapSelectedFaces: MapSelectedFacesService,
        private availabilityService: AvailabilityService,
        private lockedServiceV2: LockInfoV2Service,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.mapSelectedFaces.selectedFaces$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.selectedFaces = new Set<number>(faces.map((face) => face.id));
        });

        this.loading = true;
        sendObservablesInSequence([this.getAvailability(), this.getLockedFaces()]).subscribe({
            next: ([availability, lockedFaces]) => {
                if (availability) {
                    this.unitFacesAvailable = availability;
                }

                if (lockedFaces) {
                    this.unitFacesBlocked = lockedFaces;
                }

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getAvailability(): Observable<any> {
        if (!this.showAvailability) return of(null);

        const faceIds = this.faces.map((face) => face.id);

        return this.availabilityService.getFacesFullAvailability(faceIds, this.startDate, this.endDate, true).pipe(
            switchMap((response) => {
                if (isNull(response)) return of(null);
                const groupByFacesId: Dictionary<FaceAvailability[]> = response.data;

                const unitFacesAvailable = new Map<number, any>();

                for (const faceId of faceIds) {
                    const f = this.faces.find((f) => f.id === faceId);
                    unitFacesAvailable.set(
                        Number(faceId),
                        computeFaceAvailabilityData(
                            groupByFacesId[faceId] || [],
                            f!.setting!,
                            {
                                start: this.startDate,
                                end: this.endDate,
                            },
                            f!.type_element
                        )
                    );
                }

                return of(unitFacesAvailable);
            })
        );
    }

    private getLockedFaces(): Observable<any> {
        if (!this.showLock) return of(null);

        const faceIds = this.faces.map((face) => face.id);
        const params = {
            ranges: {
                start: this.startDate,
                end: this.endDate,
            },
            faces: faceIds,
            sort: {
                day: SortDirection.ASC,
            },
        };

        return this.lockedServiceV2.getAll(params).pipe(
            takeUntil(this.onDestroy),
            switchMap((response) => {
                return of(groupFaceLocked(faceIds, response.data));
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public selectFace(face: Face): void {
        this.mapSelectedFaces.selectFace(face);
    }

    public unselectFace(face: Face): void {
        this.mapSelectedFaces.unselectFace(face);
    }

    public onChangeLockStatus(faceId: number, status: boolean): void {
        this.changeLockStatus.emit({
            [faceId]: status,
        });
    }

    protected getMatTooltip(face: Face): string {
        if (!this.unitFacesAvailable.get(face.id)) return 'loading.label';

        if (!face.enabled) return 'face.disabled';

        if (
            this.availabilityType === AvailabilityType.TOTAL &&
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
            this.availabilityType === AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return (
                this.translateService.instant('availability.not_available_partially') +
                (face.type_element === 'digital' ? this.translateService.instant('schedule.check_unit_face') : '')
            );
        }

        return 'add';
    }

    protected isDisabled(face: Face): boolean {
        if (!this.unitFacesAvailable.get(face.id)) return true;

        if (!face.enabled) return true;

        if (
            this.availabilityType === AvailabilityType.TOTAL &&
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
            this.availabilityType === AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.PARTIAL &&
            this.unitFacesAvailable.get(face.id)?.availability_type !== AvailabilityType.TOTAL
        ) {
            return true;
        }

        return false;
    }
}
