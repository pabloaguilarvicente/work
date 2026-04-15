import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Discount } from '@modules/admin/settings/general/discounts/discounts.model';
import { DiscountsService } from '@modules/admin/settings/general/discounts/discounts.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'discounts-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
        InvianInputDateRangeComponent,
    ],
})
export class DiscutionsBasicInformationComponent implements OnInit {
    public formGroup!: FormGroup;
    public currentData: Discount | null = null;

    public categorySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'discounts/categories',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    public tierCriterionSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            // {
            //     id: 'prices_range',
            //     name: 'price.range',
            // },
            {
                id: 'percentage_range',
                name: 'percentage.range',
            },
            // {
            //     id: 'products_quantity',
            //     name: 'products.quantity',
            // },
        ],
    };

    @Output() nexData = new EventEmitter<Discount>();
    @Output() nextStep = new EventEmitter<number>();

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private discountsService: DiscountsService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.getDiscount(parseInt(params['id']));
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
            discount_categories_id: new FormControl<number | null>(null),
            tier_criterion: new FormControl<string | null>(null, [Validators.required]),
            active: new FormControl<boolean>(true),
            start_date: new FormControl<string | null>(null),
            finish_date: new FormControl<string | null>(null),
        });
    }

    private getDiscount(id: number): void {
        this.formGroup.disable();

        this.discountsService.get(id).subscribe({
            next: (response) => {
                this.currentData = response.data;

                this.setFormData();
            },
        });
    }

    private setFormData(): void {
        if (!this.currentData) return;

        this.formGroup.patchValue({
            name: this.currentData.name,
            description: this.currentData.description,
            discount_categories_id: this.currentData.category?.id || null,
            tier_criterion: this.currentData.tier_criterion,
            active: this.currentData.active,
            start_date: this.currentData.start_date
                ? new Date(this.currentData.start_date + DateFormat.START_HOUR)
                : null,
            finish_date: this.currentData.finish_date
                ? new Date(this.currentData.finish_date + DateFormat.END_HOUR)
                : null,
        });

        if (this.currentData.category) {
            this.categorySelectorConfig.dataSource = [this.currentData.category];
        }

        this.formGroup.enable();

        this.nexData.emit(this.currentData);
    }

    private updateDiscount(): void {
        if (!this.currentData) return;

        const params = this.formGroup.value;
        if (params.start_date) {
            params.start_date = Dates.format(params.start_date, DateFormat.DATE_01);
        }
        if (params.finish_date) {
            params.finish_date = Dates.format(params.finish_date, DateFormat.DATE_01);
        }

        this.discountsService.update(this.currentData.id, params).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.invianMessages.success(response.message);

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                this.nexData.emit(response.data);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private addDiscount(): void {
        const params = removeNulls(this.formGroup.value);
        if (params.start_date) {
            params.start_date = Dates.format(params.start_date, DateFormat.DATE_01);
        }
        if (params.finish_date) {
            params.finish_date = Dates.format(params.finish_date, DateFormat.DATE_01);
        }

        this.discountsService.create(params).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.invianMessages.success(response.message);

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                this.nexData.emit(response.data);
                this.nextStep.emit(1);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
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

                        if (this.currentData?.id) {
                            this.formGroup.patchValue({
                                name: this.currentData.name,
                                description: this.currentData.description,
                                discount_categories_id: this.currentData.category?.id || null,
                                tier_criterion: this.currentData.tier_criterion,
                                active: this.currentData.active,
                                start_date: this.currentData.start_date,
                                finish_date: this.currentData.finish_date,
                            });
                        } else {
                            this.router.navigate(['/settings/general/discounts']);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/settings/general/discounts']);
        }
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.currentData) {
            this.updateDiscount();
        } else {
            this.addDiscount();
        }
    }
}
