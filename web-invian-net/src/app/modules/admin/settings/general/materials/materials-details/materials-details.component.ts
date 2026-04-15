import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { MaterialCategory } from '@modules/admin/settings/general/material-categories/material-categories.model';
import { MaterialCategoriesService } from '@modules/admin/settings/general/material-categories/material-categories.service';
import { Material } from '@modules/admin/settings/general/materials/materials.model';
import { MaterialsService } from '@modules/admin/settings/general/materials/materials.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-materials-details',
    templateUrl: './materials-details.component.html',
    imports: [
        MatButtonModule,
        MatSelectModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class MaterialsDetailsComponent implements OnInit, IDeactivateComponent {
    public id?: number;
    public formGroup!: FormGroup;
    public isLoading = false;
    public materialCategories?: MaterialCategory[];
    public actualData?: Material;
    public currencyCode: string = Currencies.getCurrency();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private materialsService: MaterialsService,
        private invianConfirmation: InvianConfirmationService,
        private materialCategoriesService: MaterialCategoriesService
    ) {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });
        this.getMaterialCategories();
    }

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
            categories_id: new FormControl<number | null>(null, [Validators.required]),
            cost: new FormControl<number | null>(null, [
                Validators.required,
                Validators.min(0),
                InvianValidators.isNumeric,
            ]),
            description: new FormControl<string | null>(null, [Validators.maxLength(250)]),
        });
        if (this.id) this.getMaterial();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getMaterialCategories(): void {
        this.materialCategoriesService.getAll({ paginate: false }).subscribe({
            next: (response) => {
                this.materialCategories = response.data;
                this.formGroup.markAsPristine();
                this.formGroup.markAsUntouched();
            },
        });
    }

    private getMaterial(): void {
        this.materialsService.get(this.id!).subscribe({
            next: (response) => {
                this.actualData = response.data;
                this.formGroup.patchValue({
                    name: response.data.name,
                    categories_id: response.data.category.id,
                    cost: response.data.cost,
                    description: response.data.description,
                });
                this.formGroup.markAsPristine();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public saveItem(): void {
        if (this.isLoading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }
        this.isLoading = true;
        if (this.id) {
            this.materialsService.update(this.id, this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.actualData = response.data;
                    this.isLoading = false;
                },
            });
        } else {
            this.materialsService.create(removeNulls(this.formGroup.value)).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.router.navigate(['settings/general/materials']);
                    this.isLoading = false;
                },
                error: () => {
                    this.isLoading = false;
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
                            this.getMaterial();
                        } else {
                            this.formGroup.markAsPristine();
                            this.router.navigate(['settings/general/materials']);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['settings/general/materials']);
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
