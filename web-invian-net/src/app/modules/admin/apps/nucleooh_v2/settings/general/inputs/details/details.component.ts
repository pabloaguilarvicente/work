/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import {
    SettingsInput,
    SettingsInputTypeOptions,
} from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { SettingsInputsService } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.service';
import { TranslateModule } from '@ngx-translate/core';
import { get, partition, uniq } from 'lodash-es';
import { Observable, finalize, map } from 'rxjs';

@Component({
    selector: 'nucleooh-settings-inputs-details',
    templateUrl: './details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatSlideToggleModule,
        MatProgressSpinner,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class SettingsInputDetailsComponent implements IDeactivateComponent {
    public input?: SettingsInput;

    public id?: number;
    public formGroup!: FormGroup;
    public optionsFormGroup!: FormGroup;
    public isLoading = false;
    public typeElementsData = Object.values(SettingsInputTypeOptions);

    public fileTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            { id: FileTypes.xlsx, name: 'Excel' },
            { id: FileTypes.pdf, name: 'PDF' },
            { id: FileTypes.docx, name: 'Word' },
            { id: FileTypes.image, name: 'image.label' },
            { id: FileTypes.video, name: 'video.label' },
            { id: FileTypes.pptx, name: 'PowerPoint' },
            { id: FileTypes.zip, name: 'ZIP' },
            { id: FileTypes.audio, name: 'types_activities.audio' },
            { id: FileTypes.html, name: 'HTML' },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private inputService: SettingsInputsService
    ) {
        this.formInit();
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.formGroup.markAsPristine();
                this.getInput();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.optionsFormGroup = new FormGroup(
            {
                // For select and multi_select type
                options: new FormGroup({}),
                // For progress type
                start: new FormControl(null, [Validators.min(0)]),
                end: new FormControl(null, [Validators.min(1)]),
                // For image type
                show_image_timestamp: new FormControl(false),
                // For file type
                acceptedFileTypes: new FormControl<null | string[]>(null),
            },
            {
                validators: InvianValidators.numberRangeValidator('start', 'end', false),
            }
        );

        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
            type: new FormControl(null, [Validators.required]),
        });

        this.formGroup.get('type')?.valueChanges.subscribe((value) => {
            if (value === 'progress') {
                this.optionsFormGroup.get('start')?.addValidators([Validators.required]);
                this.optionsFormGroup.get('end')?.addValidators([Validators.required]);
            } else {
                this.optionsFormGroup.get('start')?.clearValidators();
                this.optionsFormGroup.get('end')?.clearValidators();

                this.optionsFormControls['start'].setValue(null);
                this.optionsFormControls['end'].setValue(null);

                this.optionsFormGroup.get('start')?.addValidators([Validators.min(0)]);
                this.optionsFormGroup.get('end')?.addValidators([Validators.min(1)]);
            }

            if (value === 'image') {
                this.optionsFormGroup.get('show_image_timestamp')?.setValidators([Validators.required]);
            } else {
                this.optionsFormGroup.get('show_image_timestamp')?.clearValidators();
            }

            this.optionsFormGroup.updateValueAndValidity();
        });
    }

    private getInput(): void {
        this.inputService.get(this.id!).subscribe({
            next: (response) => {
                this.input = response.data;
                this.formGroup.patchValue(response.data);
                this.setValues();
            },
        });
    }

    private setValues(): void {
        if (!this.input) return;

        if (this.formGroup.get('type')?.value === 'select' || this.formGroup.get('type')?.value === 'multi_select') {
            const { select, multi_select } = this.input.options;

            (select ?? multi_select).forEach((option: string, index: number) => {
                (this.optionsFormGroup.get('options') as FormGroup).addControl(
                    index.toString(),
                    new FormControl(option, [Validators.required])
                );
            });
        }

        if (this.formGroup.get('type')?.value === 'progress' && this.input) {
            if (this.input.options.start >= 0) {
                this.optionsFormControls['start'].setValue(this.input.options.start);
            }
            if (this.input.options.end > 0) {
                this.optionsFormControls['end'].setValue(this.input.options.end);
            }
        }

        if (this.formGroup.get('type')?.value === 'image') {
            this.optionsFormControls['show_image_timestamp'].setValue(
                get(this.input, 'options.show_image_timestamp', false)
            );
        }

        if (this.formGroup.get('type')?.value === 'file') {
            const [fileTypes, mimeTypes] = partition(this.input.options.acceptedFileTypes, (fileType) =>
                Files.isFileType(fileType)
            );

            const extraFileTypes = Object.keys(Files.groupByFileTypes(mimeTypes));

            const totalFileTypes = uniq([...fileTypes, ...extraFileTypes]);

            this.optionsFormControls['acceptedFileTypes'].setValue(totalFileTypes);
        }

        this.formGroup.controls['type'].disable();
        this.formGroup.markAsPristine();
        this.formGroup.markAsUntouched();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get typeFormControls() {
        return get(SettingsInputTypeOptions, this.formGroup.get('type')?.value) || null;
    }

    public get optionsFormControls(): any {
        return this.optionsFormGroup.controls;
    }

    public get optionsSelectorFG(): FormGroup<any> {
        return this.optionsFormGroup.get('options') as FormGroup;
    }

    public get optionsList(): string[] {
        return Object.keys(this.optionsSelectorFG.controls);
    }

    public get hasChanges(): boolean {
        if (this.formGroup.disabled || this.optionsFormGroup.disabled) {
            return false;
        }

        if (this.formGroup.dirty || this.optionsFormGroup.dirty) {
            return true;
        }

        return false;
    }

    public get isInvalid(): boolean {
        return (
            this.formGroup.invalid ||
            this.optionsFormGroup.invalid ||
            (this.optionsList.length === 0 &&
                (this.formGroup.get('type')?.value === 'select' ||
                    this.formGroup.get('type')?.value === 'multi_select'))
        );
    }

    public saveItem(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'inputs',
        };

        if (!this.hasChanges || this.isInvalid) {
            return;
        }

        this.isLoading = true;

        const formValues = { ...this.formGroup.getRawValue() };

        this.formGroup.disable();

        if (this.formGroup.get('type')?.value === 'select') {
            const values = Object.values(this.optionsSelectorFG.value);
            formValues.options = { select: values };
        }

        if (this.formGroup.get('type')?.value === 'multi_select') {
            const values = Object.values(this.optionsSelectorFG.value);
            formValues.options = { multi_select: values };
        }

        if (this.formGroup.get('type')?.value === 'progress') {
            formValues.options = {
                start: this.optionsFormControls['start'].value,
                end: this.optionsFormControls['end'].value,
            };
        }

        if (this.formGroup.get('type')?.value === 'image') {
            formValues.options = {
                show_image_timestamp: this.optionsFormControls['show_image_timestamp'].value,
            };
        }

        if (this.formGroup.get('type')?.value === 'file') {
            formValues.options = {
                acceptedFileTypes: this.optionsFormControls['acceptedFileTypes'].value,
            };
        }

        if (this.id) {
            this.inputService
                .update(this.id, formValues)
                .pipe(
                    finalize(() => {
                        this.formGroup.enable();
                        this.isLoading = false;
                    })
                )
                .subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);
                        this.formGroup.markAsPristine();
                        this.optionsFormGroup.markAsPristine();
                    },
                });
        } else {
            this.inputService
                .create(formValues)
                .pipe(
                    finalize(() => {
                        this.formGroup.enable();
                        this.isLoading = false;
                    })
                )
                .subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);
                        this.formGroup.markAsPristine();
                        this.router.navigate(['/apps/nucleooh_v2/settings/general'], navigationExtras);
                    },
                });
        }
    }

    public addOption(): void {
        const lastIndex = Object.keys((this.optionsFormGroup.get('options') as FormGroup).controls).length;

        (this.optionsFormGroup.get('options') as FormGroup).addControl(
            lastIndex + '',
            new FormControl('', [Validators.required])
        );
    }

    public deleteOption(control: string): void {
        (this.optionsFormGroup.get('options') as FormGroup).removeControl(control);

        if (!this.input) return;

        const { select, multi_select } = this.input.options;

        const values = new Set(Object.values(this.optionsSelectorFG.value));

        const result = (select ?? multi_select).every((option: string) => {
            return values.has(option);
        });

        if (!result) {
            this.optionsFormGroup.get('options')?.markAsDirty();
        } else {
            this.optionsFormGroup.get('options')?.markAsPristine();
        }
    }

    public cancel(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'inputs',
        };

        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.formGroup.markAsPristine();
                        if (this.id) {
                            this.getInput();
                        } else {
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], navigationExtras);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], navigationExtras);
        }
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
