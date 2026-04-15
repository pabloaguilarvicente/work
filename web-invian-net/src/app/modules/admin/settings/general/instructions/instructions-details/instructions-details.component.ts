import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Instruction, InstructionTypesData } from '@modules/admin/settings/general/instructions/instructions.model';
import { InstructionsService } from '@modules/admin/settings/general/instructions/instructions.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { get } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-instructions-details',
    templateUrl: './instructions-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class InstructionsDetailsComponent implements IDeactivateComponent {
    private instruction?: Instruction;

    public formGroup!: FormGroup;
    public id?: number;
    public typeElementsData = Object.values(InstructionTypesData);

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private instructionsService: InstructionsService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getInstruction();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Init form
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
            type: new FormControl<string | null>(null, [Validators.required]),
        });
    }

    /**
     * Get instruction data
     */
    private getInstruction(): void {
        if (!this.id) return;

        this.formGroup.disable();
        this.instructionsService.get(this.id).subscribe({
            next: (response) => {
                this.instruction = response.data;
                this.setInstruction();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Set instruction data on the form
     */
    private setInstruction(): void {
        if (!this.instruction) return;

        this.formGroup.patchValue(this.instruction);
        this.formGroup.enable();

        if (this.id) {
            this.formGroup.controls['type'].disable();
        }
    }

    /**
     * Add instruction
     */
    private addInstruction(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.instructionsService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['/settings/general/instructions']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Update instruction
     */
    private updateInstruction(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.instructionsService.update(this.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();

                if (this.id) {
                    this.formGroup.controls['type'].disable();
                }
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get typeFormControls() {
        return get(InstructionTypesData, this.formGroup.get('type')?.value) || null;
    }

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.updateInstruction();
        } else {
            this.addInstruction();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/general/instructions', () => {
                this.getInstruction();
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
