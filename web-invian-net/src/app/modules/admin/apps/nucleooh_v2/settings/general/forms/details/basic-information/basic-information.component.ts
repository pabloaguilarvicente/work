import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { NavigationExtras, Router } from '@angular/router';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SettingsCategoriesService } from '@modules/admin/apps/nucleooh_v2/settings/general/categories/settings-categories.service';
import { FormEditor, SettingsForm } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { SettingsFormsService } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SimpleModel } from '@shared/models/simple.model';

@Component({
    selector: 'nucleooh-settings-forms-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatProgressSpinner,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class BasicInformationComponent implements OnInit {
    public formGroup!: FormGroup;

    public isLoading = false;
    public canEditOptions = [
        {
            id: FormEditor.CREATOR,
            name: 'creators.label',
        },
        {
            id: FormEditor.FLOW_RESPONSIBLE,
            name: 'responsible.flow',
        },
    ];
    public categories: SimpleModel[] = [];

    @Input() id?: number;
    @Output() save = new EventEmitter<SettingsForm>();

    constructor(
        private router: Router,
        private formService: SettingsFormsService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private formCategoriesService: SettingsCategoriesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            categories_id: new FormControl<number | null>(null, [Validators.required]),
            options: new FormGroup({
                editors: new FormControl<FormEditor | null>(null, [Validators.required]),
            }),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
        });

        if (this.id) {
            this.getForm();
        }
        this.getFormCategories();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getForm(): void {
        this.formService.get(this.id!).subscribe({
            next: (response) => {
                this.formGroup.controls['categories_id'].setValue(response.data.category.id);
                this.formGroup.controls['name'].setValue(response.data.name);
                this.formGroup.controls['description'].setValue(response.data.description);
                (this.formGroup.controls['options'] as FormGroup).controls['editors'].setValue(
                    response.data.options.editors
                );
                this.save.emit(response.data);
            },
        });
    }

    private getFormCategories(): void {
        this.formCategoriesService.getAll().subscribe({
            next: (response) => {
                this.categories = response.data;
            },
        });
    }

    private saveForm(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.formService.update(this.id, params).subscribe({
            next: (response) => {
                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.invianMessages.success(response.message);
            },
        });
    }

    private addForm(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.formService.create(params).subscribe({
            next: (response) => {
                this.formGroup.enable();
                this.invianMessages.success(response.message);
                this.save.emit(response.data);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.saveForm();
        } else {
            this.addForm();
        }
    }

    public cancel(): void {
        const navigationExtras: NavigationExtras = {
            fragment: 'form-categories',
        };
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        if (this.id) {
                            this.getForm();
                        } else {
                            this.formGroup.markAsPristine();
                            this.router.navigate(['/apps/nucleooh_v2/settings/general'], navigationExtras);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/apps/nucleooh_v2/settings/general'], navigationExtras);
        }
    }
}
