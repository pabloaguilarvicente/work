import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { DiscountTier } from '@modules/admin/settings/general/discounts/discounts-details/tiers/discount-tiers.model';
import { DiscountTiersService } from '@modules/admin/settings/general/discounts/discounts-details/tiers/discount-tiers.service';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { isNil } from 'lodash-es';

interface TiersDialogData {
    discountId: number;
    tierCriterion: string;
    tier?: DiscountTier;
}

@Component({
    selector: 'app-tiers-dialog',
    templateUrl: './tiers-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
    ],
})
export class TiersDialogComponent extends InvianCloseDialog<TiersDialogComponent> {
    public formGroup!: FormGroup;
    public readonly currencyCode: string = Currencies.getCurrency();

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: 'amount',
                name: 'amount.label',
            },
            {
                id: 'percentage',
                name: 'percentage.label',
            },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private dialogRef: MatDialogRef<TiersDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: TiersDialogData,
        private discountTiersService: DiscountTiersService
    ) {
        super();
        this.initForm();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            lower_limit: new FormControl<number | null>(null),
            upper_limit: new FormControl<number | null>(null),
            type: new FormControl<string | null>('percentage', [Validators.required]),
            value: new FormControl<number | null>(null),
            maximum_value: new FormControl<number | null>(null),
        });

        if (this.data.tier) {
            this.setForm();
        }

        this.onBeforeClose();
    }

    private setForm(): void {
        if (!this.data.tier) return;

        this.formGroup.patchValue({
            lower_limit: this.data.tier.lower_limit,
            upper_limit: this.data.tier.upper_limit,
            type: this.data.tier.type,
            value: this.toAbsolute(this.data.tier.value),
            maximum_value: this.toAbsolute(this.data.tier.maximum_value),
        });
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.cancel();
        });
    }

    private updateTier(): void {
        if (!this.data.tier) return;

        this.discountTiersService.update(this.data.tier.id, this.formGroup.value).subscribe({
            next: (response) => {
                this.dialogRef.close(response.data);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private addTier(): void {
        const params = removeNulls(this.formGroup.value);
        params.discounts_id = this.data.discountId;

        this.discountTiersService.create(params).subscribe({
            next: (response) => {
                this.dialogRef.close(response.data);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private toAbsolute(value: number | null): number | null {
        if (isNil(value)) return null;
        return Math.abs(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public cancel(): void {
        this.closeDialog(this.formGroup);
    }

    public submit(): void {
        if (!this.formGroup.dirty || this.formGroup.disabled || this.formGroup.invalid) return;

        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.data.tier) {
            this.updateTier();
        } else {
            this.addTier();
        }
    }
}
