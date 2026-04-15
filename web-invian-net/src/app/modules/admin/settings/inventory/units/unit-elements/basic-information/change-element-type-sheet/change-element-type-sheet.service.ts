/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { Process } from '@modules/admin/settings/inventory/units/unit-elements/basic-information/change-element-type-sheet/change-element-type-sheet.component';
import { UnitElementType, UnitRequest } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Observable, catchError, concat, of, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ChangeElementTypeSheetService {
    /**
     * Constructor
     */
    constructor(
        private unitsService: UnitsService,
        private unitFacesService: UnitFacesService
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Process execution methods
    // --------------------------------------------------------------------------------------------

    /**
     * Executes a series of processes sequentially.
     */
    executeProcesses(
        processes: Process[],
        processCallback: (process: Process) => Observable<any>,
        onComplete: () => void
    ): void {
        const observables: Observable<any>[] = [];

        processes.forEach((process) => {
            if (process.status === 'success') return;

            const observable = processCallback(process).pipe(
                tap({
                    next: (response: any) => {
                        process.status = 'success';
                        process.result = response;
                    },
                    error: (error: HttpErrorResponse) => {
                        process.status = 'error';
                        process.result = error;
                    },
                }),
                catchError((error) => of(error))
            );

            observables.push(observable);
        });

        // Si no hay observables, llamamos a onComplete directamente
        if (observables.length === 0) {
            onComplete();
            return;
        }

        concat(...observables).subscribe({
            complete: () => {
                // Una vez que todos los procesos se han completado, llamamos a onComplete
                onComplete();
            },
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Process methods
    // --------------------------------------------------------------------------------------------

    updateUnitProcess(unitId: number, elementType: UnitElementType, unit?: UnitRequest): Observable<any> {
        const body = {
            name: unit?.name,
            description: unit?.description,
            cities_id: unit?.cities_id,
            address: unit?.address,
            type_element: elementType,
            types_units_id: unit?.types_units_id,
            location: unit?.location,
            schedules_id: unit?.schedules_id,
        };

        return this.unitsService.updateUnit(removeNulls(body), unitId);
    }

    updateFaceProcess(faceId: number, elementType: UnitElementType): Observable<any> {
        const body = {
            type_element: elementType,
        };

        return this.unitFacesService.updateUnitFace(faceId, body);
    }
}
