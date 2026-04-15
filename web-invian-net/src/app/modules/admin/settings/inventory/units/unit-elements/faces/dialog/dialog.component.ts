/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { typeImage } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { FaceTypesService } from '@modules/admin/settings/inventory/face-types/face-types.service';
import { Face, FaceResponseDialog } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { FaceDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices-faces.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { FaceDialogData } from '@modules/admin/settings/inventory/units/unit-elements/faces/dialog/dialog.model';
import { FaceTagsComponent } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.component';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { UnitCamera } from '@shared/models/camera.model';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { CamerasService } from '@shared/services/cameras.service';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianUploadComponent,
        FaceTagsComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> implements OnInit {
    public formGroup!: FormGroup;
    public loading = {
        general: false,
        type_face: true,
        camera: true,
        save: false,
    };
    public allowedTypes: string[] = [...typeImage];
    public isMixed = false;
    public haveCamera = false;
    public elementTypes: string[] = ['static', 'digital'];
    public cameras: UnitCamera[] = [];
    private file: File | null = null;
    private deviceId!: number;
    public dimensionsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row?.area} ${row?.unit}²`,
            captions: (row) => `${row?.aspect_ratio} | ${row?.raw}`,
        },
        serviceParams: {
            route: 'units/faces/types/measures',
            params: {
                fields: [],
                unit_type: this.data.face?.type_unit?.id ?? this.data.unit?.type_unit?.id,
                sort: { aspect_ratio: SortDirection.ASC },
                paginate: false,
                contains: { fields: ['area', 'unit', 'aspect_ratio', 'raw'] },
            },
        },
    };
    public typeFaceSelectorConfig: SelectorConfig<Omit<FaceType, 'description'>> = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name ?? '',
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent, FaceResponseDialog>,
        @Inject(MAT_DIALOG_DATA) public data: FaceDialogData,
        private unitFacesService: UnitFacesService,
        private faceTypesService: FaceTypesService,
        private camerasService: CamerasService,
        private unitsDevicesService: UnitsDevicesService
    ) {
        super();
        this.formInit();
    }

    ngOnInit(): void {
        if (this.data.face?.id) {
            this.getUnitFaceDataById(this.data.face);
        }

        if (this.data.face?.id && !this.data.alreadyFetchCamera) {
            this.getCameraByFaceId(this.data.face.id);
        }

        this.getFaceTypes();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Initialize the form
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            type_element: new FormControl<string | null>(null),
            types_faces_id: new FormControl<number | null>(null, Validators.required),
            types_measures_id: new FormControl<number | null>(null, Validators.required),
            camera: new FormControl<number | null>(null),
            illuminated: new FormControl<boolean | null>(false),
            description: new FormControl<string>('', Validators.maxLength(250)),
        });

        const typeElement = this.data.face?.unit?.type_element ?? this.data.unit?.type_element;

        if (typeElement === 'mixed') {
            this.isMixed = true;
        } else if (typeElement) {
            this.formGroup.controls['type_element'].setValue(typeElement);
        }

        this.onBeforeClose();
    }

    /**
     * Get the data of the face by id
     * @param data : Face - Face data
     */
    private getUnitFaceDataById(data: Face): void {
        this.loading.general = true;

        if (data) {
            this.formGroup.controls['types_faces_id'].setValue(data.type_face?.id);
            this.formGroup.controls['type_element'].setValue(data.type_element);
            this.formGroup.controls['types_measures_id'].setValue(data.type_measure?.id);
            this.formGroup.controls['illuminated'].setValue(data.illuminated);
            this.formGroup.controls['description'].setValue(data.description);
        }

        this.unitFacesService.getUnitFace(data.id).subscribe({
            next: (response: ResponseI) => {
                if (!data) {
                    this.formGroup.controls['types_faces_id'].setValue(response.data.type_face.id);
                    this.formGroup.controls['type_element'].setValue(response.data.type_element);
                    this.formGroup.controls['types_measures_id'].setValue(response.data.type_measure.id);
                    this.formGroup.controls['illuminated'].setValue(response.data.illuminated);
                    this.formGroup.controls['description'].setValue(response.data.description);
                }

                this.loading.general = false;

                if (this.data.camera) {
                    this.getCameras();
                    this.haveCamera = true;
                    this.formGroup.controls['camera'].setValue(this.data.camera.id);
                }
            },
            error: () => {
                this.closeDialogOnError();
            },
        });
    }

    /**
     * Get the options for the camera selector
     */
    private getCameras(): void {
        this.loading.camera = true;

        const params = {
            fields: ['id', 'camera', 'ip'],
            units: [this.data.face?.unit?.id ?? this.data.unit?.id],
        };
        this.camerasService.getDeviceCameras(params).subscribe({
            next: (response) => {
                this.cameras = response.data;
                this.loading.camera = false;
            },
            error: () => {
                this.closeDialogOnError();
            },
        });
    }

    /**
     * Get the camera by face id
     * @param faceId : number - Face id
     */
    private getCameraByFaceId(faceId: number) {
        const params: QueryParams = {
            fields: ['id'],
            face: faceId,
        };
        this.unitsDevicesService
            .getUnitDevicesFaces(params)
            .pipe(
                switchMap((response: ResponseI) => {
                    if (!response || response.data.length <= 0) {
                        this.loading.general = false;
                        return of({ ...response, message: 'no_device_found' });
                    }

                    this.deviceId = response.data[0].id;

                    return this.camerasService.getCameraByFace({
                        devices_faces: response.data[0].id,
                        fields: ['id', 'camera.id', 'camera.brand', 'camera.detail', 'camera.ip'],
                    });
                })
            )
            .subscribe((response) => {
                this.loading.general = false;

                if (response.message === 'no_device_found' || !response.data || response.data.length === 0) {
                    return;
                }

                this.haveCamera = true;
                this.formGroup.controls['camera'].setValue(this.data.camera?.id);

                this.data.camera = response.data[0].camera;
                this.data.cameraFaceId = response.data[0].id;
            });
    }

    /**
     * Get the options for the type face selector
     */
    private getFaceTypes(): void {
        this.loading.type_face = true;

        const params = {
            fields: ['id', 'name'],
        };
        this.faceTypesService.getFaceTypes(params).subscribe({
            next: (response) => {
                const facesUsedMap = new Map();

                this.data.typeFacesAlreadyUsed.forEach((face: Face) => {
                    facesUsedMap.set(face.id, face);
                });

                // Delete face types that are already taken in the unit
                this.typeFaceSelectorConfig.dataSource = response.data.filter((faceType: any) => {
                    return !facesUsedMap.has(faceType.id);
                });

                // If the face already has a face type, add it to the list
                if (this.data.face?.type_face) {
                    this.typeFaceSelectorConfig.dataSource.push(this.data.face.type_face);
                }

                this.loading.type_face = false;
            },
            error: () => {
                this.closeDialogOnError();
                this.loading.type_face = false;
            },
        });
    }

    /**
     * Add a new face to the unit
     * @param unitFace : any - Face to add
     */
    private addUnitFace(unitFace: Face) {
        this.unitFacesService.addUnitFace(unitFace).subscribe({
            next: (response) => {
                const uploadImage$: Observable<ResponseI> = this.handleUploadImage(response.data, response.data.id);
                const cameraChange$ = this.handleCameraChange(unitFace);
                forkJoin([uploadImage$, cameraChange$]).subscribe({
                    next: ([responseUploadImage, responseCameraChange]) => {
                        const faceCreated: Face = responseUploadImage.data;

                        faceCreated.camera = responseCameraChange.data?.camera ?? undefined;

                        this.matDialogRef.close({
                            face: faceCreated,
                            faceCamera: responseCameraChange.data,
                        });
                    },
                });
            },
        });
    }

    /**
     * Update a face of the unit
     * @param data : any - Face to update
     * @param faceId : number - Face id
     */
    private updateUnitFace(data: Face, faceId: number) {
        let updateUnitFace$: Observable<ResponseI>;

        // If the face has an image
        if (this.file) {
            updateUnitFace$ = this.handleUploadImage(data, faceId);
        }
        // If the face has not image
        else {
            updateUnitFace$ = this.unitFacesService.updateUnitFace(faceId, data);
        }

        forkJoin([updateUnitFace$, this.handleCameraChange(data)]).subscribe({
            next: ([responseUpdateUnitFace, responseCameraChange]) => {
                const editedFace: Face = responseUpdateUnitFace.data;

                editedFace.camera = responseCameraChange.data?.camera ?? undefined;

                this.matDialogRef.close({
                    face: editedFace,
                    faceCamera: responseCameraChange.data
                        ? {
                              ...responseCameraChange.data,
                              cameraFaceId: responseCameraChange.data.cameraFaceId ?? responseCameraChange.data.id,
                          }
                        : null,
                });
            },
            error: () => {
                this.closeDialogOnError();
            },
        });
    }

    /**
     * Uploads the image of the face and add image url to the edited face
     * @param data : Face - Face to update
     * @param faceId : number - Face id
     * @returns : Observable<ResponseI> - Response of the update request
     */
    private handleUploadImage(data: Face, faceId: number): Observable<ResponseI> {
        // If the face has not image
        if (!this.file) {
            return of({
                error: false,
                message: '',
                code: 0,
                data: data,
            });
        }

        const formData = new FormData();
        formData.append('file', this.file as File);
        formData.append('devices_faces_id', faceId.toString());

        return this.unitFacesService.uploadImage(formData).pipe(
            catchError(() => {
                this.closeDialogOnError();
                return of();
            }),
            switchMap((response) => {
                data.image_url = response.data.path;
                return this.unitFacesService.updateUnitFace(faceId, data);
            })
        );
    }

    /**
     * Determines what would be the request to the API
     * @param data : Face - Face to update
     * @returns : Observable<ResponseI> - Response of the request
     */
    private handleCameraChange(data: Face): Observable<ResponseI> {
        //If the face had a camera and now it doesn't
        if (this.data.camera && this.data.cameraFaceId && !data.camera) {
            return this.camerasService.deleteCameraFace(this.data.cameraFaceId).pipe(
                map((response) => {
                    return {
                        ...response,
                        data: null,
                    };
                })
            );
        }

        let obs: Observable<ResponseI<Partial<FaceDevice>[]>>;

        if (!this.deviceId) {
            const params = {
                fields: ['id'],
                face: this.data.face?.id,
            };
            obs = this.unitsDevicesService.getUnitDevicesFaces(params);
        } else {
            obs = of({
                error: false,
                message: '',
                code: 0,
                data: [{ id: this.deviceId }],
            });
        }

        return obs.pipe(
            switchMap((response: ResponseI) => {
                if (!response || response.data.length <= 0) {
                    return of({
                        error: false,
                        message: 'no_device_found',
                        code: 0,
                        data: null,
                    });
                }

                this.deviceId = response.data[0].id;

                // If it didn't have a camera and now it has one
                if (!this.data.camera && data.camera) {
                    const params = {
                        devices_faces_id: this.deviceId,
                        devices_cameras_id: data.camera,
                    };
                    return this.camerasService.addCameraByFace(params);
                }

                const cameraHasChanged = data.camera !== this.data.camera?.id;
                // If the face had a camera and now it has another
                if (data.camera && cameraHasChanged && this.data.cameraFaceId) {
                    const params = {
                        devices_faces_id: this.deviceId,
                        devices_cameras_id: data.camera,
                    };
                    return this.camerasService.updateCameraFace(params, this.data.cameraFaceId);
                }

                // If the face had a camera and now it has the same
                return of({
                    error: false,
                    message: 'not_changed',
                    code: 0,
                    data: {
                        camera: this.data.camera,
                    },
                });
            })
        );
    }

    /**
     * Close dialog in case of error and show the error message
     */
    private closeDialogOnError() {
        this.loading.general = false;

        setTimeout(() => {
            this.matDialogRef.close();
        }, 2500);
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.cancel();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Getter for form controls
     */
    public get formControls() {
        return this.formGroup?.controls;
    }

    /**
     * Close dialog
     */
    public cancel(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Add or update a face of the unit
     */
    public submit(): void {
        if (this.formGroup.invalid || this.loading.general) {
            return;
        }

        this.matDialogRef.disableClose = true;
        this.loading.save = true;
        this.formGroup.disable();
        this.formGroup.markAsPristine();

        const unitFace = this.formGroup.getRawValue();
        unitFace.units_id = this.data.face?.unit?.id ?? this.data.unit?.id;
        unitFace.enabled = true;

        if (this.data && this.data.face?.id) {
            // Is Editing
            this.updateUnitFace(unitFace, this.data.face?.id);
            return;
        }

        // Is creating
        this.addUnitFace(unitFace);
    }

    /**
     * Toggle the visibility of the camera selector
     */
    public toggleAssignCamera(): void {
        this.haveCamera = !this.haveCamera;

        if (!this.haveCamera) {
            this.formGroup.controls['camera'].clearValidators();
            this.formGroup.controls['camera'].setValue(null);
            this.formGroup.controls['camera'].markAsDirty();
            this.formGroup.controls['camera'].updateValueAndValidity();
            return;
        }

        this.formGroup.controls['camera'].addValidators([Validators.required]);
        this.formGroup.controls['camera'].updateValueAndValidity();

        if (this.cameras.length === 0) {
            this.getCameras();
        }
    }

    /**
     * Toggle the illumination of the face
     */
    public toggleIllumination(): void {
        const haveIllumination = this.formGroup.get('illuminated')?.value;

        this.formGroup.get('illuminated')?.setValue(!haveIllumination);
        this.formGroup.get('illuminated')?.markAsDirty();
    }

    /**
     * Handle the change of the image
     * @param files : File[] - Files to upload
     */
    public onFileChange(files: File[]): void {
        this.file = files[0];
        this.formGroup.markAsDirty();
    }

    public onFileDelete(): void {
        this.file = null;
        this.formGroup.markAsDirty();
    }
}
