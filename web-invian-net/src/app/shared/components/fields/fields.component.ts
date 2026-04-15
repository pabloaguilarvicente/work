/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FuseAlertComponent } from '@fuse/components/alert';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { Field, FieldDecorator, FieldDecorators, FieldValidators } from '@shared/components/fields/fields.model';
import { assign, get } from 'lodash-es';

interface Errors {
    field: Field;
    messages: string[];
}

@Component({
    selector: 'app-fields',
    templateUrl: './fields.component.html',
    imports: [
        LowerCasePipe,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatDatepickerModule,
        MatSelectModule,
        TranslateModule,
        FuseAlertComponent,
    ],
})
export class FieldsComponent implements OnChanges {
    // private properties
    private fieldDecorators = FieldDecorators;

    // public properties
    public fields: Field[] = [];
    public errors: Errors[] = [];

    // Inputs
    @Input() template_id?: number;
    @Input() template?: Template | null;
    @Input() formGroup: FormGroup = new FormGroup({});
    @Input() data: any;
    @Input() decorators: Record<string, FieldDecorator> = {};

    // Outputs
    @Output() errorsChange = new EventEmitter<Errors[]>();

    /**
     * Constructor
     */
    constructor(private templatesService: TemplatesService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('decorators' in changes) {
            this.fieldDecorators = assign({}, this.fieldDecorators, this.decorators);
        }

        if ('template_id' in changes && !('template' in changes)) {
            this.getTemplate();
        } else if ('template' in changes) {
            this.setFields(this.template?.options?.fields);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get template
     */
    private getTemplate(): void {
        if (!this.template_id) return;
        this.templatesService.find(this.template_id).subscribe({
            next: (response) => {
                this.template = response.data;
                this.setFields(this.template.options?.fields);
            },
        });
    }

    /**
     * Set fields
     */
    private setFields(fields?: Field[]): void {
        this.removeFormControls();

        this.errors = [];

        if (fields) {
            this.fields = fields;

            this.fields.forEach((field) => {
                const controlName = field.key ?? field.name;

                field.decorator = get(this.fieldDecorators, field.name, null);

                switch (field.type) {
                    case 'input':
                    case 'textarea':
                    case 'select':
                        this.formGroup.addControl(
                            controlName,
                            new FormControl(get(this.data, controlName, null), this.getValidators(field.validators))
                        );
                        break;
                    case 'range':
                        this.formGroup.addControl(controlName, new FormGroup({}));

                        field.items?.forEach((item) => {
                            const data = get(this.data, controlName, null);

                            (this.formGroup.get(controlName) as FormGroup)?.addControl(
                                item.name,
                                new FormControl(get(data, item.name, null), this.getValidators(item.validators))
                            );
                        });
                        break;
                    default:
                        this.formGroup.addControl(controlName, new FormControl(get(this.data, controlName, null)));

                        this.validate(field);
                        break;
                }
            });
            this.formGroup.updateValueAndValidity();
        } else {
            this.fields = [];
        }

        setTimeout(() => {
            this.errorsChange.emit(this.errors);
        });
    }

    private removeFormControls(): void {
        Object.keys(this.formGroup.value).forEach((key) => {
            this.formGroup.removeControl(key);
        });
        this.formGroup.updateValueAndValidity();
    }

    /**
     * Get validators
     */
    private getValidators(validators?: FieldValidators): ValidatorFn[] | null {
        if (!validators) return null;

        const formValidators = [];

        if (validators.required) {
            formValidators.push(Validators.required);
        }

        if (validators.min_value) {
            formValidators.push(Validators.min(validators.min_value));
        }

        if (validators.max_value) {
            formValidators.push(Validators.max(validators.max_value));
        }

        if (validators.min_length) {
            formValidators.push(Validators.minLength(validators.min_length));
        }

        if (validators.max_length) {
            formValidators.push(Validators.maxLength(validators.max_length));
        }

        return formValidators;
    }

    private validate(field: Field): void {
        const messages: string[] = [];

        const controlName = field.key ?? field.name;

        if (field.validators?.required) {
            switch (field.validators?.type) {
                case 'number':
                    if (!get(this.data, controlName, null)) {
                        messages.push('required');
                    }
                    break;
                case 'string':
                case 'array':
                    if ((get(this.data, controlName, null) ?? '').length <= 0) {
                        messages.push('required');
                    }
                    break;
            }
        }

        if (field.validators?.required || get(this.data, controlName, null)) {
            switch (field.validators?.type) {
                case 'number':
                    if (field.validators?.min_value) {
                        if (get(this.data, controlName, 0) < field.validators.min_value) {
                            messages.push('min');
                        }
                    }

                    if (field.validators?.max_value) {
                        if (get(this.data, controlName, 0) > field.validators.max_value) {
                            messages.push('max');
                        }
                    }
                    break;
                case 'string':
                case 'array':
                    if (field.validators?.min_length) {
                        if ((get(this.data, controlName, null) ?? '').length < field.validators.min_length) {
                            messages.push('minlength');
                        }
                    }

                    if (field.validators?.max_length) {
                        if ((get(this.data, controlName, null) ?? '').length > field.validators.max_length) {
                            messages.push('maxlength');
                        }
                    }
                    break;
            }
        }

        if (messages.length === 0) return;

        this.errors.push({
            field: field,
            messages: messages,
        });
    }
}
