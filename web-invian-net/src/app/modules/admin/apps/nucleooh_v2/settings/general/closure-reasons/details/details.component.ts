import { Component, OnInit } from '@angular/core';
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
import { ClosureReasonsService } from '@modules/admin/apps/nucleooh_v2/settings/general/closure-reasons/closure-reasons.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SimpleModel } from '@shared/models/simple.model';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-details',
    templateUrl: './details.component.html',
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
export class ClosureReasonsDetailsComponent implements IDeactivateComponent, OnInit {
    public formGroup!: FormGroup;
    public currentData: SimpleModel | null = null;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private closureReasonService: ClosureReasonsService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();
    }
    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.formGroup.disable();
                this.currentData = {
                    name: undefined,
                };
                this.getClosureReason(parseInt(params['id']));
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getClosureReason(id: number): void {
        this.closureReasonService.getRequestClosureReasons(id).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.formGroup.patchValue(response.data);
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.formGroup.markAsPristine();

                        if (this.currentData?.id) {
                            this.formGroup.patchValue(this.currentData);
                        } else {
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                                fragment: 'closure_reasons',
                            });
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                fragment: 'closure_reasons',
            });
        }
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.currentData?.id) {
            this.closureReasonService.updateRequestClosureReasons(this.currentData.id, this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.markAsPristine();
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
        } else {
            this.closureReasonService.createRequestClosureReasons(this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                        fragment: 'closure_reasons',
                    });
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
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
