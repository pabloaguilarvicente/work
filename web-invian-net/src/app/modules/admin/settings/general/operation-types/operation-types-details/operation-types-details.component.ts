import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OperationType } from '@modules/admin/settings/general/operation-types/operation-types.model';
import { OperationTypesService } from '@modules/admin/settings/general/operation-types/operation-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-operation-types-details',
    templateUrl: './operation-types-details.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class OperationTypesDetailsComponent implements IDeactivateComponent {
    public id?: number;
    public formGroup!: FormGroup;
    private operation?: OperationType;

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService,
        private operationTypesService: OperationTypesService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getOperations();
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

    private getOperations(): void {
        if (!this.id) return;

        this.formGroup.disable();
        this.operationTypesService.get(this.id).subscribe({
            next: (response) => {
                this.operation = response.data;
                this.setOperation();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setOperation(): void {
        if (!this.operation) return;

        this.formGroup.patchValue(this.operation);
        this.formGroup.enable();
    }

    private addOperation(): void {
        this.operationTypesService.create(removeNulls(this.formGroup.value)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['settings/general/operation-types']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateOperation(): void {
        if (!this.id) return;

        this.operationTypesService.update(this.id, this.formGroup.value).subscribe({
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

    public submit(): void {
        if (!this.formGroup.dirty || this.formGroup.disabled || this.formGroup.invalid) {
            return;
        }

        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.id) {
            this.updateOperation();
        } else {
            this.addOperation();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/general/operation-types', () => {
                this.getOperations();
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
