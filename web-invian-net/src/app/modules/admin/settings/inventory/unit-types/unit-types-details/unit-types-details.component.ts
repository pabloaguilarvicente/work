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
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-unit-types-details',
    templateUrl: './unit-types-details.component.html',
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
export class UnitTypesDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    private unitType?: UnitType;

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private unitTypesService: UnitTypesService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getUnitType();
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
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getUnitType(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        this.unitTypesService.get(this.id).subscribe({
            next: (response) => {
                this.unitType = response.data;
                this.setUnitType();
            },
        });
    }

    private setUnitType(): void {
        if (!this.unitType) {
            return;
        }
        this.formGroup.patchValue(this.unitType);
        this.formGroup.enable();
    }

    private addUnitType(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.unitTypesService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['/settings/inventory/unit-types']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateUnitType(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.unitTypesService.update(this.id, params).subscribe({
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
            this.updateUnitType();
        } else {
            this.addUnitType();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/inventory/unit-types', () => {
                this.getUnitType();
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
