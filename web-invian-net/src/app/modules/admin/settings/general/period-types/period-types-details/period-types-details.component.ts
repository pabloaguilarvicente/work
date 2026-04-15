import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PeriodType, PeriodTypes } from '@modules/admin/settings/general/period-types/period-types.model';
import { PeriodTypesService } from '@modules/admin/settings/general/period-types/period-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-period-types-details',
    templateUrl: './period-types-details.component.html',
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
export class PeriodTypesDetailsComponent implements OnInit, IDeactivateComponent {
    public formGroup: FormGroup;
    public id?: number;
    public periodType?: PeriodType;

    public dayTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'day',
                name: 'time_system.day',
            },
            {
                id: 'week',
                name: 'time_system.week',
            },
            {
                id: 'month',
                name: 'time_system.month',
            },
            {
                id: 'year',
                name: 'time_system.year',
            },
        ],
    };

    /**
     * Contructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private periodTypesService: PeriodTypesService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(64),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
            date_type: new FormControl<PeriodTypes>('day', [Validators.required]),
            quantity: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
        });
    }

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;
            this.id = parseInt(params['id']);
            this.getPeriodTypeDetails(this.id);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getPeriodTypeDetails(id: number): void {
        this.formGroup.disable();
        this.periodTypesService.get(id).subscribe((response) => {
            this.periodType = response.data;
            this.pathFormGroup(this.periodType);
            this.formGroup.enable();
        });
    }

    private updatePeriodType(): void {
        this.formGroup.disable();
        this.periodTypesService.update(this.id!, this.formGroup.value).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.periodType = response.data;
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private createPeriodType(): void {
        this.formGroup.disable();
        this.periodTypesService.create(removeNulls(this.formGroup.value)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                // TODO: validate route
                this.router.navigate(['../'], { relativeTo: this.activatedRoute });
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private pathFormGroup(periodType: PeriodType): void {
        this.formGroup.patchValue({
            name: periodType.name,
            description: periodType.description,
            date_type: periodType.date_type,
            quantity: periodType.quantity,
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        if (this.id && this.periodType) {
            this.pathFormGroup(this.periodType);
        } else {
            // TODO: validate route
            this.router.navigate(['../'], { relativeTo: this.activatedRoute });
        }
    }

    public submit(): void {
        if (this.formGroup.invalid) {
            return;
        }

        if (this.id) {
            this.updatePeriodType();
        } else {
            this.createPeriodType();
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
