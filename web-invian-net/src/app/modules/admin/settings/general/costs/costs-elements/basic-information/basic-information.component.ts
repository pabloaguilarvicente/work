import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Costs } from '@modules/admin/settings/general/costs/costs.model';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'costs-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    @Output() completed = new EventEmitter<boolean[]>();
    @Output() hasChanges = new EventEmitter<boolean>();

    public formGroup!: FormGroup;
    public loading = false;
    public currencyCode: string = Currencies.getCurrency();

    private costs: Costs | null = null;
    private onDestroy = new Subject<void>();

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private costsService: CostsService
    ) {
        this.formInit();
    }

    ngOnInit() {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.costs = costs;

            if (!this.costs) return;
            this.setFormData(this.costs);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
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
            amount: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });

        this.formGroup.valueChanges.subscribe(() => {
            this.hasChanges.emit(this.formGroup.dirty);
        });
    }

    private setFormData(currentValue: Costs): void {
        this.formGroup.disable();

        this.formGroup.patchValue({
            name: currentValue.name,
            amount: currentValue.amount,
            description: currentValue.description,
        });

        this.formGroup.enable();
    }

    private updateCosts(): void {
        if (!this.costs) return;

        this.costsService.update(this.costs.id, this.formGroup.value).subscribe({
            next: (response) => {
                this.loading = false;
                this.costs = response.data;
                this.costsService.costsNext = this.costs;
                this.invianMessages.success(response.message);

                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.hasChanges.emit(this.formGroup.dirty);
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }

    private addCosts(): void {
        this.costsService.create(removeNulls(this.formGroup.value)).subscribe({
            next: (response) => {
                this.loading = false;
                this.costs = response.data;
                this.costsService.costsNext = this.costs;
                this.invianMessages.success(response.message);

                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.hasChanges.emit(this.formGroup.dirty);
                this.goForward();
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }

    private goForward(): void {
        this.completed.emit([true, true]);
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

                        if (this.costs?.id) {
                            this.formGroup.patchValue(this.costs);
                        } else {
                            this.router.navigate(['/settings/general/costs']);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/settings/general/costs']);
        }
    }

    public submit(): void {
        if (this.formGroup.invalid || this.loading || !this.formGroup.dirty) {
            return;
        }

        this.loading = true;

        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.costs) {
            this.updateCosts();
        } else {
            this.addCosts();
        }
    }
}
