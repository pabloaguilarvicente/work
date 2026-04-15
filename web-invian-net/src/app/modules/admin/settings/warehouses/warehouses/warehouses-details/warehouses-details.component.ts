import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Warehouse } from '@modules/admin/settings/warehouses/warehouses/warehouses.model';
import { WarehousesService } from '@modules/admin/settings/warehouses/warehouses/warehouses.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-warehouses-details',
    templateUrl: './warehouses-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class WarehousesDetailsComponent implements OnInit, IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;

    public seriesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + ' | ' + row?.prefix,
            captions: 'description',
        },
        serviceParams: {
            route: 'series',
            params: {
                fields: ['id', 'name', 'prefix', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public citiesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/cities',
            params: {
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService,
        private warehousesService: WarehousesService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getWarehouse();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            series_id: new FormControl<number | null>(null, Validators.required),
            cities_id: new FormControl<number | null>(null, Validators.required),
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getWarehouse(): void {
        if (!this.id) return;

        this.formGroup.disable();
        this.warehousesService.get(this.id).subscribe({
            next: (response) => {
                this.setWarehouse(response.data);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setWarehouse(data: Warehouse): void {
        if (!data) return;

        this.formGroup.patchValue({
            series_id: data.serie.id,
            cities_id: data.city.id,
            name: data.name,
            description: data.description,
        });

        if (data.city) {
            this.citiesSelectorConfig.dataSource = [data.city];
        }

        if (data.serie) {
            this.seriesSelectorConfig.dataSource = [data.serie];
        }

        this.formGroup.enable();

        this.formGroup.controls['series_id'].disable();
    }

    private addWarehouse(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.warehousesService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['/settings/warehouses/warehouses']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateWarehouse(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.warehousesService.update(this.id, params).subscribe({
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
        trimForm(this.formGroup);

        if (this.id) {
            this.updateWarehouse();
        } else {
            this.addWarehouse();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/warehouses/warehouses', () => {
                this.getWarehouse();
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
