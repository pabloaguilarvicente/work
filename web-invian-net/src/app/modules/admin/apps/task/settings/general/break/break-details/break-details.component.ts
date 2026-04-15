/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { BreakCategoriesService } from '@modules/admin/apps/task/settings/general/break-categories/break-categories.service';
import { BreakService } from '@modules/admin/apps/task/settings/general/break/break.service';
import { TranslateModule } from '@ngx-translate/core';
import { SimpleModel } from '@shared/models/simple.model';
import { Observable, finalize, map } from 'rxjs';

@Component({
    selector: 'app-break-details',
    templateUrl: './break-details.component.html',
    imports: [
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
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class BreakDetailsComponent implements IDeactivateComponent, OnInit {
    public id?: number;
    public formGroup!: FormGroup;
    public isLoading = false;
    public breakCategories?: any[];

    public actualData?: SimpleModel;

    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private breakService: BreakService,
        private breakCategoriesService: BreakCategoriesService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });
        this.getBreakCategories();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            categories_id: new FormControl('', [Validators.required]),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
        });
        if (this.id) this.getBreak();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getBreakCategories(): void {
        this.breakCategoriesService.getBreakCategories({ paginate: false }).subscribe({
            next: (response) => {
                this.breakCategories = response.data;
            },
        });
    }

    private getBreak(): void {
        this.breakService.getBreak(this.id!).subscribe({
            next: (response) => {
                this.actualData = response.data;
                this.formGroup.patchValue({
                    name: response.data.name,
                    categories_id: response.data.category.id,
                    description: response.data.description,
                });
                this.formGroup.markAsPristine();
                this.formGroup.markAsUntouched();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public saveItem(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'breaks',
        };

        if (this.isLoading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }
        this.isLoading = true;
        this.formGroup.disable();
        if (this.id) {
            this.breakService
                .saveBreak(this.id, this.formGroup.value)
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
                        this.isLoading = false;
                    },
                });
        } else {
            this.breakService
                .addBreak(this.formGroup.value)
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
                        this.isLoading = false;
                    },
                });
        }
    }

    public cancel(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'breaks',
        };
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        if (this.id) {
                            this.getBreak();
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
