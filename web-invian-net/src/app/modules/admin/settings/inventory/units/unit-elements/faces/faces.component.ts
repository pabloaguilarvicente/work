import { LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { CostsDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/costs-dialog/costs-dialog.component';
import { FacePricesDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-prices-dialog.component';
import { MaterialsDialogComponent } from '@modules/admin/settings/inventory/faces/dialogs/materials-dialog/materials-dialog.component';
import { Face, FaceResponseDialog } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { DialogComponent } from '@modules/admin/settings/inventory/units/unit-elements/faces/dialog/dialog.component';
import { FullFilled, Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule } from '@ngx-translate/core';
import { FaceCamera } from '@shared/models/camera.model';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { CamerasService } from '@shared/services/cameras.service';
import { Dictionary } from 'lodash';
import { keyBy } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'unit-faces',
    templateUrl: './faces.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        LowerCasePipe,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatMenuModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianNumbersPipe,
    ],
})
export class FacesComponent implements OnInit, OnDestroy, OnChanges {
    private alreadyFetchedUnitData = false;
    private devicesIds = new Map<number, number>();
    private unit: Unit | null = null;
    private onDestroy = new Subject<void>();

    public cameras = new Map<number, Pick<FaceCamera, 'cameraFaceId' | 'camera'>>();
    public camerasAreLoading = new Map<number, boolean>();
    public facesAreLoading = true;
    public resultsLength = 0;
    public skeletonLoader = new Array(8).fill(0);
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public unitFaces: Face[] = [];
    public viewMode: 'grid' | 'list' = 'grid';

    public columns: Columns[] = [
        {
            header: { key: 'image_url', label: 'image.label' },
            cell: 'image_url',
            type: 'template',
            sortable: false,
            hide: { label: 'image.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'template',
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
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'illuminated', label: 'illuminated.label' },
            cell: 'illuminated',
            type: 'template',
            sortable: true,
            hide: { label: 'illuminated.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Input() mode: 'create' | 'update' = 'create';
    @Input() unitId: number | null = null;

    @Output() goBack = new EventEmitter<boolean>();
    @Output() isFullfilled = new EventEmitter<FullFilled>();
    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private unitsService: UnitsService,
        private unitFacesService: UnitFacesService,
        private camerasService: CamerasService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['unitId'] && changes['unitId'].currentValue) {
            this.getUnitData();
        }
    }

    ngOnInit(): void {
        if (this.unitId && !this.alreadyFetchedUnitData) {
            this.alreadyFetchedUnitData = true;
            this.getUnitData();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Update faces visualized in DOM
     * @param faceEdited : Face - face edited
     * @param index : number - index of face in array
     * @returns
     */
    private updateDOM(face: Face, index?: number): void {
        if (this.viewMode === 'list') {
            this.getUnitsFaces();
            return;
        }

        if (face.image_url) {
            face.image_url += `?v=${new Date().getTime()}`;
        }

        if (index || index === 0) {
            this.unitFaces.splice(index, 1, { ...face });
        } else {
            this.unitFaces.push({ ...face });
        }

        this.resultsLength = this.unitFaces.length;
        this.loadData.emit(this.unitFaces.length);
    }

    /**
     * Get camera of all the faces
     * @param faces : Face[] - faces to get their cameras
     */
    private getCamerasByFaces(faces: Face[]): void {
        if (faces.length <= 0) {
            return;
        }

        const facesIds = faces.map((face: Face) => face.id);

        facesIds.forEach((id: number) => {
            this.camerasAreLoading.set(id, true);
        });

        const params = {
            units_faces: facesIds,
            fields: ['id', 'camera.id', 'camera.brand', 'camera.detail', 'camera.ip', 'unit.face.id', 'device.id'],
        };
        this.camerasService.getCameraByFace(params).subscribe({
            next: (response) => {
                const groupedByFaces: Dictionary<FaceCamera> = keyBy(response.data, 'unit.face.id');
                facesIds.forEach((id: number) => {
                    this.camerasAreLoading.set(id, false);
                    if (!groupedByFaces[id]) return;
                    this.devicesIds.set(id, groupedByFaces[id].device.id);
                    this.cameras.set(id, {
                        camera: groupedByFaces[id].camera,
                        cameraFaceId: groupedByFaces[id].id!,
                    });
                });
            },
            error: () => {
                facesIds.forEach((id: number) => {
                    this.camerasAreLoading.set(id, false);
                });
            },
        });
    }

    /**
     * Get data of the unit
     */
    private getUnitData(): void {
        this.alreadyFetchedUnitData = true;
        this.unitsService
            .getSelectedUnit()
            .pipe(takeUntil(this.onDestroy))
            .subscribe({
                next: (response: Unit | null) => {
                    if (!response || !response.type_element || !response.type_unit) {
                        return;
                    }
                    this.unit = response;

                    this.getUnitsFaces();
                },
            });
    }

    /**
     * Get faces of the unit
     */
    private getUnitsFaces(): void {
        this.facesAreLoading = true;

        const params: QueryParams = {
            units: this.unitId,
            fields: [
                'id',
                'illuminated',
                'image_url',
                'type_element',
                'type_face.id',
                'type_face.name',
                'city',
                'unit',
                'type_unit.id',
                'type_unit.name',
                'description',
                'type_measure',
                'enabled',
                'created_at',
            ],
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
        };

        this.unitFacesService.getUnitFaces(params).subscribe({
            next: (response) => {
                this.unitFaces = response.data;
                this.facesAreLoading = false;
                this.resultsLength = response.data.length;

                this.loadData.emit(response.data.length);

                if (this.unit?.type_element !== 'static') {
                    const digitalFaces = response.data.filter((face: Face) => {
                        this.camerasAreLoading.set(face.id, face.type_element === 'digital');
                        return face.type_element === 'digital';
                    });

                    this.getCamerasByFaces(digitalFaces);
                }
            },
        });
    }

    /**
     * Add, update or delete camera and deviceId of their maps
     * @param response : FaceResponseDialog - Face response from dialog
     */
    private handleCameraChange(response: FaceResponseDialog): void {
        // camera has been added or updated

        if (response.face.camera && response.faceCamera) {
            if (
                this.cameras.has(response.face.id) &&
                this.cameras.get(response.face.id)?.camera.id === response.face.camera.id
            ) {
                return;
            }

            this.cameras.set(response.face.id, {
                camera: response.face.camera,
                cameraFaceId: response.faceCamera.cameraFaceId,
            });

            if (response.faceCamera.device) {
                this.devicesIds.set(response.face.id, response.faceCamera.device.id);
            }
        }
        // camera has been deleted
        else if (!response.faceCamera && this.cameras.has(response.face.id)) {
            this.cameras.delete(response.face.id);
            this.devicesIds.delete(response.face.id);
        }
    }

    /**
     * Handle response from dialog
     * @param face : Face - Face response from dialog
     * @param index : number - index of face in array
     * @returns
     */
    private handleResponseFromDialog(response: FaceResponseDialog, index?: number): void {
        this.handleCameraChange(response);
        this.updateDOM(response.face, index);
    }

    private updateUnitFace(faceId: number, data: Partial<Face>): void {
        this.unitFacesService.updateUnitFace(faceId, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getUnitsFaces();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Open a dialog to add a face
     */
    public addFace(): void {
        const typeFacesAlreadyUsed = this.unitFaces.map((face) => face.type_face);

        this.matDialog
            .open(DialogComponent, {
                width: '95%',
                maxWidth: '500px',
                maxHeight: '90vh',
                autoFocus: false,
                data: {
                    unit: this.unit,
                    typeFacesAlreadyUsed: typeFacesAlreadyUsed,
                },
            })
            .afterClosed()
            .subscribe((response: FaceResponseDialog) => {
                if (!response) {
                    return;
                }
                this.handleResponseFromDialog(response);
            });
    }

    /**
     * Delete a face
     * @param id : number - face id to delete
     */
    public deleteFace(id: number): void {
        this.facesAreLoading = true;
        this.skeletonLoader = new Array(this.resultsLength).fill(0);
        this.unitFacesService.deleteUnitFace(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.facesAreLoading = false;

                if (this.viewMode === 'list') {
                    this.getUnitsFaces();
                    return;
                }

                this.unitFaces = this.unitFaces.filter((face) => face.id !== id);
                this.resultsLength = this.resultsLength - 1;
                this.loadData.emit(this.unitFaces.length);
            },
            error: () => {
                this.facesAreLoading = false;
            },
        });
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Go back or cancel edition
     */
    public onCancelOrGoBack(): void {
        this.goBack.emit(this.mode === 'create');
    }

    /**
     * Save or go forward
     */
    public onSaveOrGoForward(): void {
        this.isFullfilled.emit();
    }

    /**
     * Open a dialog to edit a face
     * @param face : Face - face data to edit
     * @param index : number - index of face in array
     */
    public onEdit(face: Face, index?: number): void {
        const typeFacesAlreadyUsed = this.unitFaces.map((face) => face.type_face);

        if (face.image_url) face.image_url += `?v=${new Date().getTime()}`;

        this.matDialog
            .open(DialogComponent, {
                width: '95%',
                maxWidth: '500px',
                maxHeight: '90vh',
                autoFocus: false,
                data: {
                    face: face,
                    alreadyFetchCamera:
                        this.camerasAreLoading.has(face.id) && this.camerasAreLoading.get(face.id) === false,
                    camera: this.cameras.get(face.id)?.camera || null,
                    cameraFaceId: this.cameras.get(face.id)?.cameraFaceId || null,
                    typeFacesAlreadyUsed: typeFacesAlreadyUsed,
                },
            })
            .afterClosed()
            .subscribe((response: FaceResponseDialog) => {
                if (!response) {
                    return;
                }
                this.handleResponseFromDialog(response, index);
            });
    }

    public toggleDisponibility(face: Face): void {
        if (!face.enabled) {
            this.updateUnitFace(face.id, { enabled: !face.enabled });
            return;
        }

        this.invianConfirmation
            .disableLicence({ title: 'face.disable.label', message: 'face.disable.detail' })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.updateUnitFace(face.id, { enabled: !face.enabled });
                }
            });
    }

    /**
     * Open a dialog to confirm the deletion of a face
     * @param id : number - face id to delete
     */
    public openDialogToDeleteFace(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.deleteFace(id);
                }
            });
    }

    /**
     * Change view mode
     * @param mode : number - 1 = Grid Mode, 2 = List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) {
            return;
        }
        this.viewMode = mode;
    }

    public onPricesDialog(face: Face): void {
        this.matDialog.open(FacePricesDialogComponent, {
            data: face,
            width: '100%',
            maxWidth: '600px',
            autoFocus: false,
        });
    }

    public onMaterialsDialog(face: Face): void {
        this.matDialog.open(MaterialsDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
            data: face,
        });
    }

    public onCostsDialog(face: Face): void {
        this.matDialog.open(CostsDialogComponent, {
            width: '100%',
            maxWidth: '800px',
            maxHeight: '90vh',
            autoFocus: false,
            data: face,
        });
    }
}
