import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-categories-details',
    templateUrl: './categories-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinner,
        MatSlideToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class CategoriesDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    private category?: ClientCategory;

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private categoriesService: CategoriesService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getCategory();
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

    /**
     * Retrieves the category with the specified ID and sets it to the component's category property.
     * Disables the formGroup while the category is being retrieved.
     * Enables the formGroup if an error occurs while retrieving the category.
     */
    private getCategory(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        this.categoriesService.get(this.id).subscribe({
            next: (response) => {
                this.category = response.data;
                this.setCategory();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setCategory(): void {
        if (!this.category) {
            return;
        }
        this.formGroup.patchValue(this.category);
        this.formGroup.enable();
    }

    private addCategory(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.categoriesService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['settings/users/categories']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateCategory(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.categoriesService.update(params, this.id).subscribe({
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
            this.updateCategory();
        } else {
            this.addCategory();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/users/categories', () => {
                this.getCategory();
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
