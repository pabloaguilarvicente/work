import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    OpportunityLockedFaceType,
    OpportunityType,
} from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { isNull } from 'lodash-es';

@Component({
    selector: 'app-opportunity-types-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class BasicInformationComponent implements OnInit, OnChanges {
    public formGroup!: FormGroup;
    private currentData: OpportunityType | null = null;

    public userCategories: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    public faceLockTypes: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
            captions: 'description',
        },
        dataSource: [
            {
                value: OpportunityLockedFaceType.APPROVAL_FIRST,
                label: 'face_lock_types.approval_first.label',
                description: 'face_lock_types.approval_first.description',
            },
            {
                value: OpportunityLockedFaceType.RESERVATION_ORDER,
                label: 'face_lock_types.reservation_order.label',
                description: 'face_lock_types.reservation_order.description',
            },
            {
                value: OpportunityLockedFaceType.PRIORITY_DEAL,
                label: 'face_lock_types.priority_deal.label',
                description: 'face_lock_types.priority_deal.description',
            },
        ],
    };

    @Input() public opportunityTypeId?: number;

    @Output() public currentDataChanges = new EventEmitter<OpportunityType | null>();
    @Output() public hasChanges = new EventEmitter<boolean>();
    @Output() public isCreated = new EventEmitter<void>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private opportunityTypesService: OpportunityTypesService,
        private categoriesService: CategoriesService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getUserCategories();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('opportunityTypeId' in changes && changes['opportunityTypeId'].firstChange) {
            if (this.opportunityTypeId) {
                this.getOpportunityTypes(this.opportunityTypeId);
            } else {
                this.formGroup.enable();
            }
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
            color: new FormControl('', [Validators.required]),
            options: new FormGroup({
                notify: new FormControl(null),
                conversion_categories: new FormControl(null, [Validators.required]),
                notifications_categories: new FormGroup({
                    conversion_to_campaign: new FormControl<number | null>(null, [Validators.required]),
                    new_opportunity: new FormControl<number | null>(null),
                }),
                editors_categories: new FormControl<number[] | null>(null),
                faces_lock_type: new FormControl<null | OpportunityLockedFaceType>(null, [Validators.required]),
            }),
        });

        this.formGroup.valueChanges.subscribe(() => {
            this.hasChanges.emit(this.formGroup.dirty);
        });

        this.formGroup.disable();
    }

    public get optionsFG(): FormGroup {
        return this.formGroup.get('options') as FormGroup;
    }

    private getUserCategories(): void {
        const params = {
            paginate: false,
        };
        this.categoriesService.getAll(params).subscribe({
            next: (response) => {
                this.userCategories.dataSource = response.data;
                this.formGroup.enable();
            },
        });
    }

    private getOpportunityTypes(id: number): void {
        this.opportunityTypesService.get(id).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.currentDataChanges.emit(response.data);
                this.patchValue(response.data);
                this.formGroup.enable();
            },
        });
    }

    private patchValue(data: OpportunityType): void {
        this.formGroup.patchValue(data);
        this.optionsFG.controls['conversion_categories'].setValue(data.options.conversion_categories[0]);
        (this.optionsFG.controls['notifications_categories'] as FormGroup).controls['conversion_to_campaign'].setValue(
            data.options.notifications_categories.conversion_to_campaign[0]
        );
        (this.optionsFG.controls['notifications_categories'] as FormGroup).controls['new_opportunity'].setValue(
            data.options.notifications_categories.new_opportunity[0]
        );
        this.optionsFG.controls['editors_categories'].setValue(data.options.editors_categories);
        this.optionsFG.controls['faces_lock_type'].setValue(data.options.faces_lock_type);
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
                            this.patchValue(this.currentData);
                        } else {
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                                fragment: 'opportunity_types',
                            });
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                fragment: 'opportunity_types',
            });
        }
    }

    private toArray(value: undefined | number | number[]): number[] {
        if (isNull(value)) {
            return [];
        }
        if (Array.isArray(value)) {
            return value;
        }

        if (typeof value === 'number') {
            return [value];
        }
        return [];
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        const formValue = this.formGroup.value;
        formValue.options.conversion_categories = [formValue.options.conversion_categories];
        formValue.options.notifications_categories = {
            conversion_to_campaign: this.toArray(formValue.options?.notifications_categories?.conversion_to_campaign),
            new_opportunity: this.toArray(formValue.options?.notifications_categories?.new_opportunity),
        };
        formValue.options.notify = true;

        if (this.currentData?.id) {
            this.opportunityTypesService.update(this.currentData.id, formValue).subscribe({
                next: (response) => {
                    this.currentDataChanges.emit(response.data);
                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.markAsPristine();
                    this.hasChanges.emit(this.formGroup.dirty);
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
        } else {
            const value = this.formGroup.value;

            if (isNull(value.options.editors_categories)) {
                value.options.editors_categories = [];
            }

            this.opportunityTypesService.add(value).subscribe({
                next: (response) => {
                    this.currentData = response.data;
                    this.currentDataChanges.emit(response.data);
                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.markAsPristine();
                    this.hasChanges.emit(this.formGroup.dirty);
                    this.isCreated.emit();
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
        }
    }
}
