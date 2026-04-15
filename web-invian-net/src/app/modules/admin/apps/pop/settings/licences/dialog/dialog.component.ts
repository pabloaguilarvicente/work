import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidators } from '@invian/validators/validators';
import { QualityTypes } from '@modules/admin/apps/pop/settings/general/general.model';
import { CaptureType, PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { SortDirection } from '@shared/models/query-params';
import { get } from 'lodash-es';

@Component({
    selector: 'app-dialog',
    templateUrl: 'dialog.component.html',
    imports: [
        ReactiveFormsModule,
        MatDialogModule,
        MatButtonModule,
        MatInputModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> {
    public formGroup!: FormGroup;

    public schedules: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                switch (row?.type) {
                    case 'single':
                        return this.translateService.instant('simple.label');
                    case 'range':
                        return this.translateService.instant('range.label');
                }
            },
            disable: (row) => row?.type !== 'range',
            tooltip: (row) => (row?.type != 'range' ? this.translateService.instant('schedule.only_range_type') : null),
        },
        serviceParams: {
            route: 'schedules',
            params: {
                paginate: false,
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
    };

    public captureTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: 'interval',
                name: 'interval.label',
                description: 'interval.pop',
            },
            {
                id: 'cms',
                name: 'cms.label',
                description: 'cms.pop',
            },
        ],
    };

    public qualityTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'low',
                name: 'low.label',
            },
            {
                id: 'medium',
                name: 'medium.label',
            },
            {
                id: 'high',
                name: 'high.label',
            },
            {
                id: 'original',
                name: 'original.label',
            },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent>,
        private translateService: TranslateService,
        @Inject(MAT_DIALOG_DATA) public data: PopLicence
    ) {
        super();
        this.formInit();
        this.setData();
        this.onBeforeClose();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Form init
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            manual: new FormControl<boolean>(false),
            schedules_id: new FormControl<number | null>(null),
            capture_type: new FormControl<CaptureType | null>(null, Validators.required),
            capture_type_details_images_checkbox: new FormControl<boolean>(false),
            capture_type_details_images: new FormControl<number | null>({ value: null, disabled: true }),
            capture_type_details_videos_checkbox: new FormControl<boolean>(false),
            capture_type_details_videos: new FormControl<number | null>({ value: null, disabled: true }),
            options: new FormGroup({
                max_files_per_day: new FormControl<number | null>(null),
                quality: new FormGroup({
                    desktop: new FormGroup({
                        image: new FormControl<QualityTypes | null>(null, [Validators.required]),
                        video: new FormControl<QualityTypes | null>(null, [Validators.required]),
                    }),
                }),
            }),
        });
    }

    private setData(): void {
        if (this.data) {
            if (this.data.manual) {
                this.formGroup.get('manual')?.setValue(true);

                this.formGroup.get('capture_type')?.clearValidators();
                this.formGroup.get('capture_type')?.updateValueAndValidity();

                this.formGroup.get('capture_type')?.disable();
                this.formGroup.get('schedules_id')?.disable();
                return;
            }

            if (this.data.schedule) {
                this.formGroup.get('schedules_id')?.setValue(this.data.schedule.id);
                this.schedules.dataSource = [this.data.schedule];
            }

            this.formGroup.get('capture_type')?.setValue(get(this.data, 'capture_type'));
            this.formGroup
                .get('options.quality.desktop.image')
                ?.setValue(get(this.data, 'options.quality.desktop.image'));
            this.formGroup
                .get('options.quality.desktop.video')
                ?.setValue(get(this.data, 'options.quality.desktop.video'));

            switch (this.data.capture_type) {
                case 'interval':
                    this.formGroup.get('schedules_id')?.addValidators(Validators.required);

                    if (this.data.capture_type_details && this.data.capture_type_details?.length > 0) {
                        this.formGroup
                            .get('capture_type_details_images')
                            ?.setValue(this.data.capture_type_details[0].captures);
                    }

                    this.formGroup
                        .get('capture_type_details_images')
                        ?.addValidators([
                            Validators.required,
                            InvianValidators.isInteger,
                            Validators.min(5),
                            Validators.max(180),
                        ]);
                    this.formGroup.get('capture_type_details_images')?.enable();

                    this.formGroup
                        .get('options.max_files_per_day')
                        ?.setValue(get(this.data, 'options.max_files_per_day'));
                    this.formGroup
                        .get('options.max_files_per_day')
                        ?.addValidators([Validators.required, InvianValidators.isInteger, Validators.min(1)]);

                    break;
                case 'cms':
                    this.data.capture_type_details?.forEach((detail) => {
                        if (detail.type === 'image') {
                            this.formGroup.get('capture_type_details_images')?.setValue(detail.captures);
                            this.formGroup
                                .get('capture_type_details_images')
                                ?.addValidators([InvianValidators.isInteger, Validators.min(1), Validators.max(10)]);
                            this.formGroup.get('capture_type_details_images')?.enable();
                            this.formGroup.get('capture_type_details_images_checkbox')?.setValue(true);
                        }

                        if (detail.type === 'video') {
                            this.formGroup.get('capture_type_details_videos')?.setValue(detail.captures);
                            this.formGroup
                                .get('capture_type_details_videos')
                                ?.addValidators([InvianValidators.isInteger, Validators.min(1), Validators.max(10)]);
                            this.formGroup.get('capture_type_details_videos')?.enable();
                            this.formGroup.get('capture_type_details_videos_checkbox')?.setValue(true);
                        }
                    });

                    break;
            }
        }
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Save
     */
    public save(): void {
        if ((this.formGroup.invalid || !this.formGroup.dirty) && !this.formGroup.get('manual')?.value) {
            return;
        }

        if (this.formGroup.get('manual')?.value) {
            this.matDialogRef.close({
                manual: true,
            });
            return;
        }

        const settings = this.formGroup.getRawValue();
        settings.capture_type_details = [];

        switch (settings.capture_type) {
            case 'interval':
                if (settings.capture_type_details_images) {
                    settings.capture_type_details.push({
                        type: 'image',
                        captures: settings.capture_type_details_images,
                    });
                }

                break;
            case 'cms':
                if (settings.capture_type_details_images) {
                    settings.capture_type_details.push({
                        type: 'image',
                        captures: settings.capture_type_details_images,
                    });
                }

                if (settings.capture_type_details_videos) {
                    settings.capture_type_details.push({
                        type: 'video',
                        captures: settings.capture_type_details_videos,
                    });
                }

                delete settings.options.max_files_per_day;

                break;
        }

        delete settings.capture_type_details_images_checkbox;
        delete settings.capture_type_details_images;
        delete settings.capture_type_details_videos_checkbox;
        delete settings.capture_type_details_videos;

        this.matDialogRef.close(settings);
    }

    public onCaptureTypeChange(data: CaptureType): void {
        if (data === 'interval') {
            this.formGroup.get('schedules_id')?.setValidators([Validators.required]);
            this.formGroup.get('schedules_id')?.updateValueAndValidity();
        } else {
            this.formGroup.get('schedules_id')?.setValue(null);
            this.formGroup.get('schedules_id')?.clearValidators();
            this.formGroup.get('schedules_id')?.updateValueAndValidity();
        }

        this.formGroup.get('capture_type_details_images')?.setValue(null);
        this.formGroup.get('capture_type_details_videos')?.setValue(null);
        this.formGroup.get('options.max_files_per_day')?.setValue(null);

        switch (data) {
            case 'interval':
                this.formGroup.get('capture_type_details_images')?.clearValidators();
                this.formGroup
                    .get('capture_type_details_images')
                    ?.addValidators([
                        Validators.required,
                        InvianValidators.isInteger,
                        Validators.min(5),
                        Validators.max(180),
                    ]);
                this.formGroup.get('capture_type_details_images')?.updateValueAndValidity();
                this.formGroup.get('capture_type_details_images')?.enable();

                this.formGroup.get('capture_type_details_videos')?.clearValidators();
                this.formGroup.get('capture_type_details_videos')?.updateValueAndValidity();

                this.formGroup.get('options.max_files_per_day')?.clearValidators();
                this.formGroup
                    .get('options.max_files_per_day')
                    ?.addValidators([Validators.required, InvianValidators.isInteger, Validators.min(1)]);
                this.formGroup.get('options.max_files_per_day')?.updateValueAndValidity();

                break;
            case 'cms':
                this.formGroup.get('capture_type_details_images')?.clearValidators();
                this.formGroup
                    .get('capture_type_details_images')
                    ?.addValidators([InvianValidators.isInteger, Validators.min(1), Validators.max(10)]);
                this.formGroup.get('capture_type_details_images')?.updateValueAndValidity();
                this.formGroup.get('capture_type_details_images')?.disable();

                this.formGroup.get('capture_type_details_videos')?.clearValidators();
                this.formGroup
                    .get('capture_type_details_videos')
                    ?.addValidators([InvianValidators.isInteger, Validators.min(1), Validators.max(10)]);
                this.formGroup.get('capture_type_details_videos')?.updateValueAndValidity();
                this.formGroup.get('capture_type_details_videos')?.disable();

                this.formGroup.get('options.max_files_per_day')?.clearValidators();
                this.formGroup.get('options.max_files_per_day')?.updateValueAndValidity();

                break;
        }
    }

    public onChangeSelected(type: 'images' | 'videos', checked: boolean): void {
        switch (type) {
            case 'images':
                if (checked) {
                    this.formGroup.get('capture_type_details_images')?.enable();
                } else {
                    this.formGroup.get('capture_type_details_images')?.setValue(null);
                    this.formGroup.get('capture_type_details_images')?.disable();
                }
                break;
            case 'videos':
                if (checked) {
                    this.formGroup.get('capture_type_details_videos')?.enable();
                } else {
                    this.formGroup.get('capture_type_details_videos')?.setValue(null);
                    this.formGroup.get('capture_type_details_videos')?.disable();
                }
                break;
        }
    }

    public manualSelect(): void {
        if (this.formGroup.get('manual')?.value) {
            this.formGroup.get('capture_type')?.clearValidators();
            this.formGroup.get('capture_type')?.updateValueAndValidity();

            this.formGroup.get('capture_type')?.disable();
            this.formGroup.get('schedules_id')?.disable();
        } else {
            this.formGroup.get('capture_type')?.addValidators(Validators.required);

            this.formGroup.get('capture_type')?.enable();
            this.formGroup.get('schedules_id')?.enable();
        }
    }
}
