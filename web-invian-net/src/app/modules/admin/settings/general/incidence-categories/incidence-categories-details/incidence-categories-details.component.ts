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
import { IncidenceCategory } from '@modules/admin/settings/general/incidence-categories/incidence-categories.model';
import { IncidenceCategoriesService } from '@modules/admin/settings/general/incidence-categories/incidence-categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-incidence-categories-details',
    templateUrl: './incidence-categories-details.component.html',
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
export class IncidenceCategoriesDetailsComponent implements OnInit, IDeactivateComponent {
    public id?: number;
    public formGroup!: FormGroup;
    public loading = false;
    public currentData?: IncidenceCategory;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private incidenceCategoriesService: IncidenceCategoriesService,
        private invianConfirmation: InvianConfirmationService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getMaterialCategory();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getMaterialCategory(): void {
        this.incidenceCategoriesService.get(this.id!).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.formGroup.patchValue(response.data);
                this.formGroup.markAsPristine();
                this.formGroup.markAsUntouched();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public saveItem(): void {
        if (this.loading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.loading = true;

        if (this.id) {
            this.incidenceCategoriesService.update(this.id, this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.currentData = response.data;
                    this.loading = false;
                },
            });
        } else {
            this.incidenceCategoriesService.create(removeNulls(this.formGroup.value)).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.router.navigate(['/settings/general/incidence-categories']);
                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
        }
    }

    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        if (this.id) {
                            this.getMaterialCategory();
                        } else {
                            this.formGroup.markAsPristine();
                            this.router.navigate(['/settings/general/incidence-categories']);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/settings/general/incidence-categories']);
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
