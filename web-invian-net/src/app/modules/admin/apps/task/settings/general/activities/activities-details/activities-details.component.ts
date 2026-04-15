/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ActivitiesService } from '@modules/admin/apps/task/settings/general/activities/activities.service';
import { Activity, TypeElementsData } from '@modules/admin/apps/task/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';
import { SimpleModel } from '@shared/models/simple.model';
import { get } from 'lodash-es';
import { Observable, Subject, finalize, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-activities-details',
    templateUrl: './activities-details.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        DragDropModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class ActivitiesDetailsComponent implements OnDestroy, IDeactivateComponent {
    private activity!: Activity;

    public id?: number;
    public formGroup!: FormGroup;
    public optionsFormGroup!: FormGroup;
    public isLoading = false;
    public typeElementsData = Object.values(TypeElementsData);
    public actualData?: SimpleModel;
    public optionsList: string[] = [];

    public optionsControls: FormArray<FormControl> = new FormArray<FormControl>([]);
    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private activitiesService: ActivitiesService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.formGroup.markAsPristine();
                this.getActivity();
            }
        });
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
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
            type: new FormControl(null, [Validators.required]),
        });

        this.optionsFormGroup = new FormGroup({
            text: new FormControl(null, [Validators.nullValidator]),
            start: new FormControl(null, [Validators.nullValidator, Validators.min(0)]),
            end: new FormControl(null, [Validators.nullValidator, Validators.min(1)]),
            show_image_timestamp: new FormControl(false, [Validators.nullValidator]),
        });
    }

    private getActivity(): void {
        if (!this.id) return;
        this.activitiesService.getActivity(this.id).subscribe({
            next: (response) => {
                this.actualData = response.data;
                this.activity = response.data;
                this.formGroup.patchValue(response.data);
                this.setValues();
            },
        });
    }

    private setValues(): void {
        switch (this.activity?.type) {
            case 'select':
                if (this.activity.options.select.length > 0) {
                    this.optionsList = this.activity.options.select;

                    this.optionsControls = new FormArray<FormControl>(
                        this.optionsList.map(
                            (option: string) =>
                                new FormControl(option, [Validators.required, Validators.maxLength(150)])
                        )
                    );
                    this.subscribeOptionControls();
                }
                break;
            case 'multi_select':
                if (this.activity.options.multi_select.length > 0) {
                    this.optionsList = this.activity.options.multi_select;

                    this.optionsControls = new FormArray<FormControl>(
                        this.optionsList.map(
                            (option: string) =>
                                new FormControl(option, [Validators.required, Validators.maxLength(150)])
                        )
                    );
                    this.subscribeOptionControls();
                }
                break;
            case 'progress':
                if (this.activity.options.start >= 0) {
                    this.optionsFormControls['start'].setValue(this.activity.options.start);
                }
                if (this.activity.options.end > 0) {
                    this.optionsFormControls['end'].setValue(this.activity.options.end);
                }
                break;
            case 'image':
                this.optionsFormControls['show_image_timestamp'].setValue(
                    get(this.activity, 'options.show_image_timestamp', false)
                );
                break;
            case 'pop':
                this.optionsFormControls['show_image_timestamp'].setValue(
                    get(this.activity, 'options.show_image_timestamp', false)
                );
                break;
        }

        this.formGroup.controls['type'].disable();
        this.formGroup.markAsPristine();
        this.formGroup.markAsUntouched();
    }

    private subscribeOptionControls(): void {
        this.optionsControls.valueChanges.pipe(takeUntil(this.onDestroy)).subscribe(() => this.formGroup.markAsDirty());
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public drop(event: CdkDragDrop<string[]>): void {
        moveItemInArray(this.optionsList, event.previousIndex, event.currentIndex);
        moveItemInArray(this.optionsControls.controls, event.previousIndex, event.currentIndex);

        this.formGroup.markAsDirty();
    }

    public get typeFormControls() {
        return get(TypeElementsData, this.formGroup.get('type')?.value) || null;
    }

    public get optionsFormControls(): any {
        return this.optionsFormGroup.controls;
    }

    public saveItem(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'activities',
        };

        if (this.isLoading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.isLoading = true;

        const formValues = { ...this.formGroup.getRawValue() };
        this.formGroup.disable();

        switch (this.formGroup.get('type')?.value) {
            case 'select':
                formValues.options = { select: this.optionsControls.value };
                this.invianMessages.success('option.input');
                break;
            case 'multi_select':
                formValues.options = { multi_select: this.optionsControls.value };
                this.invianMessages.success('option.input');
                break;
            case 'progress':
                if (this.optionsFormControls['start'].value >= 0 && this.optionsFormControls['end'].value > 0) {
                    if (this.optionsFormControls['start'].value === null) {
                        formValues.optionStart = 0;
                    }

                    formValues.options = {
                        start: this.optionsFormControls['start'].value,
                        end: this.optionsFormControls['end'].value,
                    };
                } else {
                    this.isLoading = false;
                    return;
                }
                break;
            case 'image':
                formValues.options = {
                    show_image_timestamp: this.optionsFormControls['show_image_timestamp'].value,
                };
                break;
            case 'pop':
                formValues.options = {
                    show_image_timestamp: this.optionsFormControls['show_image_timestamp'].value,
                };
                break;
        }

        if (this.id) {
            this.activitiesService
                .editActivity(this.id, formValues)
                .pipe(
                    finalize(() => {
                        this.formGroup.enable();
                        this.formGroup.controls['type'].disable();
                        this.isLoading = false;
                    })
                )
                .subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);
                        this.formGroup.markAsPristine();
                    },
                });
        } else {
            this.activitiesService
                .addActivity(formValues)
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
                        this.router.navigate(['/apps/task/settings/general'], navigationExtras);
                    },
                });
        }
    }

    public addOption(data: string): void {
        if (!data) return;

        this.optionsList.unshift(data);
        this.optionsControls.insert(0, new FormControl(data, [Validators.required, Validators.maxLength(150)]));
        this.optionsFormControls['text'].setValue('');
        this.formGroup.markAsDirty();
    }

    public deleteOption(data: number | string): void {
        const index = this.optionsList.indexOf(`${data}`);
        if (index > -1) {
            this.optionsList.splice(index, 1);
            this.optionsControls.removeAt(index);
            this.formGroup.markAsDirty();
        }
    }

    public cancel(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'activities',
        };

        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        if (this.id) {
                            this.getActivity();
                        } else {
                            this.formGroup.markAsPristine();
                            this.router.navigate(['/apps/task/settings/general'], navigationExtras);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/task/settings/general'], navigationExtras);
        }
    }

    public getOptionControl(index: number): FormControl {
        return this.optionsControls.at(index) as FormControl;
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
