import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-advertisers-personalization',
    templateUrl: './personalization.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class AdvertisersPersonalizationComponent implements OnInit, OnDestroy {
    private advertiser?: Advertiser;
    private onDestroy = new Subject<void>();

    public paymentFormGroup!: FormGroup;
    public inventoryFormGroup!: FormGroup;
    public distributionTypeFormControl = new FormControl<string | null>(null);
    public readonly currencyCode: string = Currencies.getCurrency();

    public loading = {
        submitting: false,
    };

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: 'discount',
                name: 'discount.label',
            },
            {
                id: 'increment',
                name: 'increment.label',
            },
        ],
    };

    public distributionTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
            disable: (row) => {
                return this.inventoryFormKeys.includes(row.id.toString());
            },
        },
        dataSource: [],
    };

    @Input() id?: number | null;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private distributionTypesService: DistributionTypesService,
        private advertiserService: AdvertisersService
    ) {
        this.paymentFormGroup = new FormGroup({
            type: new FormControl<string | null>('discount', [Validators.required]),
            value: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(100)]),
        });

        this.inventoryFormGroup = new FormGroup({});
    }

    ngOnInit(): void {
        this.getDistributionTypes();

        this.getAdvertiserOrAgencyData();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getDistributionTypes(): void {
        this.distributionTypesService.getAll().subscribe({
            next: (response) => {
                this.distributionTypeSelectorConfig.dataSource = response.data;
            },
        });
    }

    /**
     * Get advertiser or agency data
     */
    private getAdvertiserOrAgencyData(): void {
        this.advertiserService.advertiser.pipe(takeUntil(this.onDestroy)).subscribe((advertiser) => {
            this.advertiser = advertiser;
            this.setPersonalization();
        });
    }

    private setPersonalization(): void {
        if (!this.advertiser) return;

        const configuration = this.advertiser.configuration;

        if (!configuration) return;

        if (configuration.payment) {
            // Initialize payment form group with existing payment
            this.paymentFormGroup.setValue({
                type: configuration.payment > 0 ? 'increment' : 'discount',
                value: Math.abs(configuration.payment),
            });

            this.paymentFormGroup.markAsPristine();
        }

        if (configuration.inventory) {
            // Initialize inventory form group with existing inventory
            Object.keys(configuration.inventory).forEach((key) => {
                this.inventoryFormGroup.addControl(
                    key,
                    new FormControl<number | null>(configuration.inventory[key], [
                        Validators.required,
                        Validators.min(0),
                        Validators.max(100),
                    ])
                );
            });

            this.inventoryFormGroup.markAsPristine();
        }
    }

    private updateAdvertiser(): void {
        if (!this.id) return;

        const params = {
            configuration: {
                payment:
                    (this.paymentFormGroup.controls['type'].value === 'increment' ? +1 : -1) *
                        this.paymentFormGroup.controls['value'].value || 0,

                inventory: this.inventoryFormGroup.value,
            },
        };
        this.advertiserService.updateAdvertiser(params, this.id).subscribe({
            next: (response) => {
                this.advertiserService.advertiser = response.data;
                this.invianMessages.success(response.message);

                this.setPersonalization();

                this.paymentFormGroup.enable();
                this.inventoryFormGroup.enable();
                this.distributionTypeFormControl.enable();
                this.loading.submitting = false;
            },
            error: () => {
                this.paymentFormGroup.enable();
                this.inventoryFormGroup.enable();
                this.distributionTypeFormControl.enable();
                this.loading.submitting = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get inventoryFormKeys(): string[] {
        return Object.keys(this.inventoryFormGroup.controls);
    }

    public getDistibutionType(key: string): DistributionType | null {
        return this.distributionTypeSelectorConfig.dataSource?.find((item) => item.id.toString() === key) || null;
    }

    public distributePercentages(item?: string | null): void {
        const totalPercentage = 100 - (item ? this.inventoryFormGroup.controls[item].value || 0 : 0);

        this.inventoryFormKeys.forEach((key) => {
            // Skip the key that is being updated
            if (key === item) return;

            const control = this.inventoryFormGroup.controls[key];

            if (control) {
                control.setValue(
                    this.inventoryFormKeys.length > 0
                        ? Number((totalPercentage / (this.inventoryFormKeys.length - (item ? 1 : 0))).toFixed(2))
                        : null
                );
                control.markAsDirty();
                control.updateValueAndValidity();
            }
        });
    }

    public addDistributionType(): void {
        if (!this.distributionTypeFormControl.value) return;

        this.inventoryFormGroup.addControl(
            this.distributionTypeFormControl.value.toString(),
            new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(100)])
        );

        this.distributionTypeFormControl.setValue(null);

        this.distributePercentages();
    }

    public removeDistributionType(key: string): void {
        if (!this.inventoryFormGroup.controls[key]) return;

        this.inventoryFormGroup.removeControl(key);

        this.distributePercentages();
    }

    public onCancel(): void {
        this.paymentFormGroup.reset();
        this.inventoryFormGroup = new FormGroup({});

        this.setPersonalization();
    }

    public onSave(): void {
        if (
            (!this.paymentFormGroup.dirty && !this.inventoryFormGroup.dirty) ||
            this.paymentFormGroup.invalid ||
            this.inventoryFormGroup.invalid ||
            this.loading.submitting
        )
            return;

        this.loading.submitting = true;

        this.paymentFormGroup.disable();
        this.inventoryFormGroup.disable();
        this.distributionTypeFormControl.disable();

        this.updateAdvertiser();
    }
}
