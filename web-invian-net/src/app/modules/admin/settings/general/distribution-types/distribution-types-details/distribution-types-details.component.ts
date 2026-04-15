import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    DistributionType,
    DistributionTypes,
} from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-distribution-types-details',
    templateUrl: './distribution-types-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class DistributionTypesDetailsComponent implements IDeactivateComponent {
    private distribution?: DistributionType;
    private isFirstLoad = true;
    private allowLogicOnFirstLoad = true;

    public formGroup!: FormGroup;
    public id?: number;

    public distributionTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                key: 'immutable',
                name: 'distribution_types.immutable',
                description: 'distribution_types.immutable_description',
            },
            {
                key: 'editable',
                name: 'distribution_types.editable',
                description: 'distribution_types.editable_description',
            },
            {
                key: 'deletable',
                name: 'distribution_types.deletable',
                description: 'distribution_types.deletable_description',
            },
        ],
    };

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService,
        private distributionTypesService: DistributionTypesService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getDistributionTypes();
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
            type: new FormControl<string | null>(null, [Validators.required]),
            impact_availability: new FormControl<boolean>(false, [Validators.required]),
        });
    }

    private getDistributionTypes(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        this.distributionTypesService.get(this.id).subscribe({
            next: (response) => {
                this.distribution = response.data;
                this.setDistributionType();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setDistributionType(): void {
        if (!this.distribution) {
            return;
        }

        const currentType = this.distribution.type as DistributionTypes;
        const currentImpactAvailability = this.distribution.impact_availability;

        if ((currentType === 'immutable' || currentType === 'editable') && !currentImpactAvailability) {
            this.allowLogicOnFirstLoad = false;
        } else {
            this.allowLogicOnFirstLoad = true;
        }

        this.formGroup.patchValue(this.distribution);
        this.formGroup.enable();

        this.onTypeChange(currentType);

        this.isFirstLoad = false;
    }

    private addDistributionType(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.distributionTypesService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['settings/general/distribution-types']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateDistributionType(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.distributionTypesService.update(this.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.restoreFormState();
            },
            error: () => {
                this.restoreFormState();
            },
        });
    }

    private restoreFormState(): void {
        this.formGroup.enable();

        const currentType = this.formGroup.get('type')?.value as DistributionTypes;
        if (currentType === 'immutable' || currentType === 'editable') {
            this.formGroup.get('impact_availability')?.disable({ emitEvent: false });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public onTypeChange(type: DistributionTypes): void {
        if (this.id && this.isFirstLoad && !this.allowLogicOnFirstLoad) {
            return;
        }

        const impactAvailabilityControl = this.formGroup.get('impact_availability');

        if (!impactAvailabilityControl) {
            return;
        }

        if (type === 'immutable' || type === 'editable') {
            impactAvailabilityControl.setValue(true);
            impactAvailabilityControl.disable();
        } else if (type === 'deletable') {
            impactAvailabilityControl.enable();
        } else {
            impactAvailabilityControl.enable();
        }
    }

    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.updateDistributionType();
        } else {
            this.addDistributionType();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/general/distribution-types', () => {
                this.getDistributionTypes();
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
