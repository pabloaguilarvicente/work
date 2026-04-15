import { Component, OnInit } from '@angular/core';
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
import { DiscountCategory } from '@modules/admin/settings/general/discount-categories/discount-categories.model';
import { DiscountCategoriesService } from '@modules/admin/settings/general/discount-categories/discount-categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-discount-categories-details',
    templateUrl: './discount-categories-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class DiscountCategoriesDetailsComponent implements OnInit, IDeactivateComponent {
    public id?: number;
    public formGroup!: FormGroup;
    public currentData?: DiscountCategory;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService,
        private discountCategoriesService: DiscountCategoriesService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getDiscountCategory();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getDiscountCategory(): void {
        if (!this.id) return;

        this.formGroup.disable();
        this.discountCategoriesService.get(this.id).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.setDiscountCategory();
            },
        });
    }

    private setDiscountCategory(): void {
        if (!this.currentData) return;

        this.formGroup.patchValue(this.currentData);
        this.formGroup.enable();
    }

    private addDiscountCategory(): void {
        this.discountCategoriesService.create(removeNulls(this.formGroup.value)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['/settings/general/discount-categories']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateDiscountCategory(): void {
        if (!this.id) return;

        this.discountCategoriesService.update(this.id, this.formGroup.value).subscribe({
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
            this.updateDiscountCategory();
        } else {
            this.addDiscountCategory();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, 'settings/general/discount-categories', () => {
                this.getDiscountCategory();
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
