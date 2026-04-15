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
import { FaceDialogData } from '@modules/admin/settings/inventory/faces/dialogs/faces-details/faces-details.model';
import { Face, FaceResponseDialog } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { FaceDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices-faces.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { FaceTagsComponent } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.component';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { UnitCamera } from '@shared/models/camera.model';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { CamerasService } from '@shared/services/cameras.service';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';

@Component({
    selector: 'app-dialog',
    templateUrl: './faces-details.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        InvianValidationErrorPipe,
        FaceTagsComponent,
        InvianUploadComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class FacesDetailsComponent extends InvianCloseDialog<FacesDetailsComponent> implements OnInit {
    public formGroup!: FormGroup;
    public loading = {
        general: false,
        type_face: false,
        camera: true,
        save: false,
    };
    public allowedTypes: string[] = [...typeImage];
    public isMixed = false;
    public haveCamera = true;
    public elementTypes: string[] = ['static', 'digital'];
    public cameras: UnitCamera[] = [];
    private file: File | null = null;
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
                contains: { fields: ['area', 'unit', 'aspect_ratio', 'raw'] },
                sort: { aspect_ratio: SortDirection.ASC },
                paginate: false,
                unit_type: this.data.face?.type_unit?.id,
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

    private deviceId!: number;

    constructor(
        private matDialogRef: MatDialogRef<FacesDetailsComponent, FaceResponseDialog>,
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

        const typeElement = this.data.face?.unit?.type_element;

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

                this.getCameraByFaceId(data.id);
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
    private getCameraByFaceId(faceId: number): void {
        this.loading.camera = true;

        const params = {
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
            .subscribe({
                next: (response) => {
                    this.loading.camera = false;

                    if (response.message === 'no_device_found' || !response.data || response.data.length === 0) {
                        this.haveCamera = false;
                        return;
                    }

                    this.getCameras();
                    this.haveCamera = true;
                    this.formGroup.controls['camera'].setValue(response.data[0].camera.id);

                    this.data.camera = response.data[0].camera;
                    this.data.cameraFaceId = response.data[0].id;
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
            units: [this.data.face?.unit?.id],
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
     * Get the options for the type face selector
     */
    private getFaceTypes(): void {
        this.loading.type_face = true;
        let typeFacesAlreadyUsed: number[];

        const params = {
            fields: ['type_face.id'],
            units: [this.data.face?.unit?.id],
        };
        this.unitFacesService
            .getUnitFaces(params)
            .pipe(
                switchMap((response) => {
                    typeFacesAlreadyUsed = response.data.map((face: any) => {
                        return face.type_face.id;
                    });
                    return this.faceTypesService.getFaceTypes({ fields: ['id', 'name'] });
                })
            )
            .subscribe({
                next: (response) => {
                    // Delete face types that are already taken in the unit
                    this.typeFaceSelectorConfig.dataSource = response.data.filter((faceType: FaceType) => {
                        return !typeFacesAlreadyUsed.includes(faceType.id);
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
     * Update a face of the unit
     * @param data : Face - Face to update
     * @param faceId : number - Face id
     */
    private updateUnitFace(data: Face, faceId: number): void {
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
    private closeDialogOnError(): void {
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
     * Close the dialog
     */
    public cancel(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Add or update a face of the unit
     */
    public submit(): void {
        if (this.formGroup.invalid || this.loading.save) {
            return;
        }

        this.loading.save = true;
        this.formGroup.disable();
        this.formGroup.markAsPristine();

        const unitFace = this.formGroup.getRawValue();
        unitFace.units_id = this.data.face?.unit?.id;
        unitFace.enabled = true;

        if (this.data && this.data.face?.id) {
            //Is Editing
            this.updateUnitFace(unitFace, this.data.face.id);
            return;
        }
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

    public toggleIllumination(): void {
        const haveIllumination = this.formGroup.get('illuminated')?.value;

        this.formGroup.get('illuminated')?.setValue(!haveIllumination);
        this.formGroup.get('illuminated')?.markAsDirty();
    }

    /**
     * Handle the file change event
     * @param files : File[] - Files to upload
     * @returns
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
