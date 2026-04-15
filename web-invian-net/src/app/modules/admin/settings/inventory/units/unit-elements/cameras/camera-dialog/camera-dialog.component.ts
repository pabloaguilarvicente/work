import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import {
    CameraDialogData,
    DeviceCamera,
} from '@modules/admin/settings/inventory/units/unit-elements/cameras/camera-dialog/camera-dialog.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { DeviceModel } from '@shared/models/model.model';
import { SortDirection } from '@shared/models/query-params';
import { SimpleModel } from '@shared/models/simple.model';
import { CamerasService } from '@shared/services/cameras.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-camera-dialog',
    templateUrl: './camera-dialog.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class CameraDialogComponent extends InvianCloseDialog<CameraDialogComponent> implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public unitDeviceId?: number | null = null;
    public brands: SimpleModel[] = [];
    public models: DeviceModel[] = [];
    public formGroup!: FormGroup;

    public loading = {
        general: false,
        brands: false,
        models: false,
    };

    public types = [
        {
            id: 'street',
            name: 'street.label',
        },
        {
            id: 'screen',
            name: 'screen.label',
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<CameraDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: CameraDialogData | null,
        private camerasService: CamerasService,
        private invianMessages: InvianMessagesService,
        private unitsService: UnitsService
    ) {
        super();
        this.formInit();
        this.onBeforeClose();
    }

    ngOnInit(): void {
        this.getBrands();
        this.getUnitDevices();

        if (this.data?.id) {
            this.getCamera(this.data.id);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            brand: new FormControl<string | null>(null, Validators.required),
            cameras_id: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
            type: new FormControl<string | null>(null, Validators.required),
            frames: new FormControl<number | null>(null, [
                Validators.required,
                InvianValidators.isInteger,
                Validators.min(0),
            ]),
            rtsp_url: new FormControl<string | null>(null, Validators.required),
            ip: new FormControl<string | null>(null, [
                Validators.pattern(
                    '^([01]?\\d\\d?|2[0-4]\\d|25[0-5])\\.([01]?\\d\\d?|2[0-4]\\d|25[0-5])\\.([01]?\\d\\d?|2[0-4]\\d|25[0-5])\\.([01]?\\d\\d?|2[0-4]\\d|25[0-5])$'
                ),
            ]),
            port: new FormControl<number | null>(null, [InvianValidators.isInteger, Validators.min(0)]),
            user: new FormControl<string | null>(null),
            password: new FormControl<string | null>(null),
            observation: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    /**
     * Get all brands to fill the brand selector
     */
    private getBrands(): void {
        this.loading.brands = true;

        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };

        this.camerasService.getBrands(params).subscribe({
            next: (response) => {
                this.brands = response.data;
                this.loading.brands = false;
            },
            error: () => {
                this.loading.brands = false;
            },
        });
    }

    /**
     * Get the devices of the unit
     */
    private getUnitDevices(): void {
        this.unitsService.unitDevice.pipe(takeUntil(this.onDestroy)).subscribe((device) => {
            if (device) {
                this.unitDeviceId = device.id;
            }
        });
    }

    /**
     *
     * @param id : number - id of the device to get the camera data
     */
    private getCamera(id: number): void {
        this.formGroup.disable();
        this.loading.general = true;

        this.camerasService.getDeviceCamera<DeviceCamera>(id).subscribe({
            next: (response) => {
                const deviceCamera = response.data;

                this.formGroup.patchValue({
                    brand: deviceCamera.camera.brand.id,
                    cameras_id: deviceCamera.camera.id,
                    ip: deviceCamera.ip,
                    port: deviceCamera.port,
                    rtsp_url: deviceCamera.rtsp_url,
                    type: deviceCamera.type,
                    frames: deviceCamera.frames,
                    user: deviceCamera.user,
                    password: deviceCamera.password,
                    observation: deviceCamera.observation,
                });

                if (deviceCamera.camera.brand.id) {
                    this.getModels();
                }

                this.loading.general = false;
                this.formGroup.enable();

                this.updateValidators();
            },
            error: () => {
                this.loading.general = false;
                this.formGroup.enable();
            },
        });
    }

    /**
     * Add a camera to a device
     */
    private addCamera(): void {
        const params = this.formGroup.value;
        delete params.brand;
        params.units_devices_id = this.unitDeviceId;

        if (!params.ip) params.ip = '0.0.0.0';
        if (!params.port) params.port = 0;
        if (!params.rtsp_url) params.rtsp_url = '-';

        this.camerasService.addDeviceCamera<DeviceCamera>(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(response);
            },
            error: () => {
                this.loading.general = false;
                this.formGroup.enable();
            },
        });
    }

    /**
     * Update a camera to a device
     * @param cameraId : number - id of the camera to update
     */
    private updateCamera(cameraId: number): void {
        const params = this.formGroup.value;
        delete params.brand;
        params.units_devices_id = this.unitDeviceId;

        if (!params.ip) params.ip = '0.0.0.0';
        if (!params.port) params.port = 0;
        if (!params.rtsp_url) params.rtsp_url = '-';

        this.camerasService.updateDeviceCamera<DeviceCamera>(params, cameraId).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(response);
                this.loading.general = false;
            },
            error: () => {
                this.loading.general = false;
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get all models to fill the model selector
     */
    public getModels(): void {
        this.loading.models = true;
        this.formGroup.controls['cameras_id'].disable();

        const params = {
            fields: ['id', 'model', 'resolution'],
            brand: this.formGroup.controls['brand'].value,
            sort: { model: SortDirection.ASC },
            paginate: false,
        };
        this.camerasService.getCameras(params).subscribe({
            next: (response) => {
                this.models = response.data;
                this.formGroup.controls['cameras_id'].enable();
                this.loading.models = false;
            },
            error: () => {
                this.loading.models = false;
                this.formGroup.controls['cameras_id'].enable();
            },
        });
    }

    public updateValidators(): void {
        const ip: string | null =
            this.formGroup.controls['ip'].value !== '0.0.0.0' ? this.formGroup.controls['ip'].value : null;
        const rtspUrl: string | null =
            this.formGroup.controls['rtsp_url'].value !== '-' ? this.formGroup.controls['rtsp_url'].value : null;
        const controls = ['ip', 'port'];

        if (ip) {
            controls.forEach((control) => {
                this.formGroup.controls[control].addValidators(Validators.required);
                this.formGroup.controls[control].updateValueAndValidity();
                this.formGroup.controls[control].enable();
            });

            this.formGroup.controls['user'].enable();
            this.formGroup.controls['password'].enable();

            this.formGroup.controls['rtsp_url'].removeValidators(Validators.required);
            this.formGroup.controls['rtsp_url'].updateValueAndValidity();
        } else {
            if (rtspUrl) {
                controls.forEach((control) => {
                    this.formGroup.controls[control].removeValidators(Validators.required);
                    this.formGroup.controls[control].updateValueAndValidity();
                    this.formGroup.controls[control].disable();
                });

                this.formGroup.controls['user'].disable();
                this.formGroup.controls['password'].disable();

                this.formGroup.controls['rtsp_url'].addValidators(Validators.required);
                this.formGroup.controls['rtsp_url'].updateValueAndValidity();
            }

            if (!rtspUrl) {
                controls.forEach((control) => {
                    this.formGroup.controls[control].removeValidators(Validators.required);
                    this.formGroup.controls[control].updateValueAndValidity();
                    this.formGroup.controls[control].enable();
                });

                this.formGroup.controls['user'].enable();
                this.formGroup.controls['password'].enable();

                this.formGroup.controls['rtsp_url'].addValidators(Validators.required);
                this.formGroup.controls['rtsp_url'].updateValueAndValidity();
            }
        }
    }

    /**
     * Add or Update a camera
     */
    public submit(): void {
        if (this.formGroup.invalid || !this.formGroup.dirty || this.loading.general || !this.unitDeviceId) {
            return;
        }

        this.loading.general = true;
        this.formGroup.disable();

        if (this.data?.id) {
            this.updateCamera(this.data.id);
        } else {
            this.addCamera();
        }
    }

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }
}
