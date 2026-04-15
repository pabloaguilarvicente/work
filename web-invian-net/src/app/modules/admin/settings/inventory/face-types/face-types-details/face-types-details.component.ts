import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { FaceTypesService } from '@modules/admin/settings/inventory/face-types/face-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-face-types-details',
    templateUrl: './face-types-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinner,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class FaceTypesDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    private faceType?: FaceType;

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private faceTypeService: FaceTypesService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getFaceType();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(25),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getFaceType(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        this.faceTypeService.get(this.id).subscribe({
            next: (response) => {
                this.faceType = response.data;
                this.setFaceType();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setFaceType(): void {
        if (!this.faceType) {
            return;
        }
        this.formGroup.patchValue(this.faceType);
        this.formGroup.enable();
    }

    private addFaceType(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.faceTypeService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['/settings/inventory/face-types']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateFaceType(): void {
        if (!this.id) {
            return;
        }

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.faceTypeService.update(this.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.updateFaceType();
        } else {
            this.addFaceType();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/inventory/face-types', () => {
                this.getFaceType();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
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
