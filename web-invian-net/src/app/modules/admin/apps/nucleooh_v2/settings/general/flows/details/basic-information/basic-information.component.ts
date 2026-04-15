import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FlowApprovalType, Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { FlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.service';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'nucleooh-settings-flows-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class BasicInformationComponent implements OnInit {
    public formGroup!: FormGroup;
    public currentData: Flows | null = null;

    public categories: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    public categoriesNotify: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },

        dataSource: [],
    };

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: FlowApprovalType.APPROVAL_ART,
                name: 'requests.type.approval_art',
                description: 'opportunities.type_description.approval_art',
                disabled: false,
            },
        ],
    };

    @Input() id?: number;
    @Output() save = new EventEmitter<Flows>();
    @Output() nextStep = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private flowsService: FlowsService,
        private categoriesService: CategoriesService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.getFlow(parseInt(params['id']));
            } else {
                this.formGroup.enable();
            }
        });

        this.getUserCategories();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
            approval_type: new FormControl(null),
            user_category_id: new FormControl<number | null>(null, [Validators.required]),
            options: new FormGroup({
                notifications_categories: new FormControl(null),
                notify_creator: new FormControl<boolean>(false),
                approve_by_creator: new FormControl<boolean>(false),
            }),
        });

        this.formGroup.controls['options'].get('approve_by_creator')?.valueChanges.subscribe((value) => {
            if (value) {
                this.formGroup.controls['user_category_id']?.clearValidators();
            } else {
                this.formGroup.controls['user_category_id']?.setValidators([Validators.required]);
            }
            this.formGroup.controls['user_category_id']?.updateValueAndValidity();
        });
    }

    private getUserCategories(): void {
        this.categoriesService.getAll().subscribe({
            next: (response) => {
                this.categories = cloneDeep(set(this.categories, 'dataSource', response.data));
                this.categoriesNotify = cloneDeep(set(this.categoriesNotify, 'dataSource', response.data));
                this.formGroup.enable();
            },
        });
    }

    private getFlow(id: number): void {
        this.flowsService.get(id).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.formGroup.patchValue({
                    name: response.data.name,
                    description: response.data.description,
                    user_category_id: response.data.user_category?.id,
                    approval_type: response.data.approval_type,
                    options: {
                        notifications_categories: response.data.options?.notifications_categories?.[0] ?? null,
                        notify_creator: response.data.options?.notify_creator ?? false,
                        approve_by_creator: response.data.options?.approve_by_creator ?? false,
                    },
                });

                this.save.emit(response.data);
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.currentData?.id) {
            const params = this.formGroup.value;
            set(params, 'color', '#000000');
            set(
                params,
                'options.notifications_categories',
                this.formGroup.value.options.notifications_categories
                    ? [this.formGroup.value.options.notifications_categories]
                    : []
            );
            this.flowsService.update(this.currentData.id, params).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.markAsPristine();
                },
                error: () => {
                    this.formGroup.enable();
                },
            });
        } else {
            // TODO: Delete color when the service does not need it
            const params = this.formGroup.value;
            set(params, 'color', '#000000');
            set(
                params,
                'options.notifications_categories',
                this.formGroup.value.options.notifications_categories
                    ? [this.formGroup.value.options.notifications_categories]
                    : []
            );
            this.flowsService.add(params).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.formGroup.enable();

                    this.save.emit(response.data);
                    this.nextStep.emit(1);
                },
                error: () => {
                    this.formGroup.enable();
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
                        this.formGroup.markAsPristine();

                        if (this.currentData?.id) {
                            this.formGroup.patchValue({
                                name: this.currentData.name,
                                description: this.currentData.description,
                                color: this.currentData.color,
                                user_category_id: this.currentData.user_category?.id,
                            });
                            this.formGroup.get('options')?.patchValue({
                                notifications_categories:
                                    this.currentData.options?.notifications_categories?.[0] ?? null,
                                notify_creator: this.currentData.options?.notify_creator ?? false,
                                approve_by_creator: this.currentData.options?.approve_by_creator ?? false,
                            });
                        } else {
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                                fragment: 'flows',
                            });
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
                fragment: 'flows',
            });
        }
    }
}
