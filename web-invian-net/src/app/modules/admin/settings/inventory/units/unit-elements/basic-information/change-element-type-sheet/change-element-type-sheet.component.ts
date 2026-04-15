/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { ChangeElementTypeSheetService } from '@modules/admin/settings/inventory/units/unit-elements/basic-information/change-element-type-sheet/change-element-type-sheet.service';
import { UnitElementType, UnitRequest } from '@modules/admin/settings/inventory/units/unit.model';
import { prepareDataErrorMessage } from '@modules/pages/error/errors/errors.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams } from '@shared/models/query-params';

interface ChangeElementTypeData {
    unitId: number;
    unit: UnitRequest;
}

export interface ProcessGroup {
    category: 'first_unit_update' | 'last_unit_update' | 'faces';
    status: 'pending' | 'success' | 'error';
    processes: Process[];
}

export interface Process {
    reference?: any;
    status: 'pending' | 'success' | 'error';
    result: any;
}

@Component({
    selector: 'app-change-element-type-sheet',
    templateUrl: './change-element-type-sheet.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressBarModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        TranslateModule,
        InvianCallbackPipe,
    ],
})
export class ChangeElementTypeSheetComponent implements OnInit {
    private newElementType: UnitElementType;
    private unitFaces: Face[] = [];

    public processGroups: ProcessGroup[] = [];
    public processGroupStatus: 'pending' | 'in-process' | 'success' | 'error' = 'pending';

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_BOTTOM_SHEET_DATA) public data: ChangeElementTypeData,
        private matBottomSheetRef: MatBottomSheetRef<ChangeElementTypeSheetComponent>,
        private unitFacesService: UnitFacesService,
        private changeElementTypeSheetService: ChangeElementTypeSheetService
    ) {
        this.newElementType = data.unit.type_element;
    }

    ngOnInit(): void {
        this.getUnitsFaces();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getUnitsFaces(): void {
        const params: QueryParams = {
            units: this.data.unitId,
            fields: ['id', 'type_element', 'unit.name', 'type_face.name', 'city.name'],
            paginate: false,
        };
        this.unitFacesService.getUnitFaces(params).subscribe({
            next: (response) => {
                this.unitFaces = response.data;
                this.processGroupStatus = 'in-process';
                this.updateUnit('mixed', this.data.unit);
            },
        });
    }

    private updateUnit(elementType: UnitElementType, unit?: UnitRequest): void {
        const processGroup = this.ensureProcessGroup(
            elementType === this.newElementType ? 'last_unit_update' : 'first_unit_update'
        );

        if (processGroup.status === 'success') {
            this.updateFaces();
            return;
        }

        if (processGroup.processes.length === 0) {
            processGroup.processes.push(this.createProcess(elementType));
        }

        this.changeElementTypeSheetService.executeProcesses(
            processGroup.processes,
            (process) =>
                this.changeElementTypeSheetService.updateUnitProcess(this.data.unitId, process.reference, unit),
            () => {
                const hasError = processGroup.processes.some((process) => process.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                if (processGroup.status === 'success') {
                    if (elementType === this.newElementType) {
                        this.processGroupStatus = 'success';
                        this.matBottomSheetRef.dismiss(processGroup.processes[0].result);
                    } else {
                        this.updateFaces();
                    }
                } else {
                    this.processGroupStatus = 'error';
                }
            }
        );
    }

    private updateFaces(): void {
        const processGroup = this.ensureProcessGroup('faces');

        if (processGroup.status === 'success') {
            this.updateUnit(this.newElementType);
            return;
        }

        if (this.unitFaces.length === 0) {
            processGroup.status = 'success';
            this.updateUnit(this.newElementType);
            return;
        }

        if (processGroup.processes.length === 0) {
            const faces = this.unitFaces.filter((face) => face.type_element !== this.newElementType);

            if (faces.length === 0) {
                processGroup.status = 'success';
                this.updateUnit(this.newElementType);
                return;
            }

            faces.forEach((face) => {
                processGroup.processes.push(this.createProcess(face));
            });
        }

        this.changeElementTypeSheetService.executeProcesses(
            processGroup.processes,
            (process) =>
                this.changeElementTypeSheetService.updateFaceProcess(process.reference.id, this.newElementType),
            () => {
                const hasError = processGroup.processes.some((process) => process.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                if (processGroup.status === 'success') {
                    this.updateUnit(this.newElementType);
                } else {
                    this.processGroupStatus = 'error';
                }
            }
        );
    }

    // --------------------------------------------------------------------------------------------
    // @ Helper methods
    // --------------------------------------------------------------------------------------------

    private ensureProcessGroup(category: ProcessGroup['category']): ProcessGroup {
        let processGroup = this.processGroups.find((item) => item.category === category);

        if (!processGroup) {
            processGroup = {
                category: category,
                status: 'pending',
                processes: [],
            };

            this.processGroups.push(processGroup);
        }

        return processGroup;
    }

    private createProcess(reference: any): Process {
        return {
            reference: reference,
            status: 'pending',
            result: null,
        };
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    /**
     * Get the progress of processes
     */
    public getProcessesProgress(processes: Process[]): { success: number; error: number; pending: number } {
        const progress = {
            success: 0,
            error: 0,
            pending: 0,
        };

        processes.forEach((process) => {
            if (process.status === 'success') progress.success += 1;
            if (process.status === 'error') progress.error += 1;
            if (process.status === 'pending') progress.pending += 1;
        });

        return progress;
    }

    public getTranslations(category: string): string {
        if (category === 'faces') {
            return 'faces.updating';
        } else {
            return 'unit.updating';
        }
    }

    public retryFailedProcess(processGroup: ProcessGroup): void {
        processGroup.status = 'pending';

        processGroup.processes.forEach((process) => {
            if (process.status === 'error') {
                process.status = 'pending';
                process.result = null;
            }
        });

        switch (processGroup.category) {
            case 'first_unit_update':
                this.updateUnit('mixed', this.data.unit);
                break;
            case 'last_unit_update':
                this.updateUnit(this.newElementType);
                break;
            case 'faces':
                this.updateFaces();
                break;
        }
    }

    public getErrorDetails(error: HttpErrorResponse): string {
        if (!error) return '';

        let errorMessage = error.error.message ?? error.message;

        if (error.error.data) {
            errorMessage += prepareDataErrorMessage(error.error.data);
        }

        return errorMessage;
    }

    public closeSheet(): void {
        this.matBottomSheetRef.dismiss();
    }
}
