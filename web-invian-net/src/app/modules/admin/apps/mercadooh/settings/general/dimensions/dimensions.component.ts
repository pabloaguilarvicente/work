import { Component, effect, EventEmitter, Input, input, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { Dimension } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-dimensions',
    templateUrl: './dimensions.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianTableComponent,
        FuseAlertComponent,
    ],
})
export class DimensionsComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() dimensions: Dimension[] = [];
    readonly hasPlatform = input<boolean>(false);

    public dimensionsForm!: FormGroup;
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'from', label: 'from.label' },
            cell: 'from',
            type: 'text',
            sortable: false,
            hide: { label: 'from.label', visible: true },
        },
        {
            header: { key: 'to', label: 'to.label' },
            cell: 'to',
            type: 'text',
            sortable: false,
            hide: { label: 'to.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Output() settingChange = new EventEmitter<Dimension[]>();

    /**
     * constructor
     */
    constructor(private formBuilder: FormBuilder) {
        this.initForm();
        effect(() => (this.hasPlatform() ? this.dimensionsForm.enable() : this.dimensionsForm.disable()));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public initForm() {
        this.dimensionsForm = this.formBuilder.group({
            name: ['', [Validators.minLength(3), Validators.maxLength(150)]],
            from: [null, Validators.min(0)],
            to: [null, Validators.min(0)],
        });
    }

    get formControls() {
        return this.dimensionsForm!.controls;
    }

    /**
     * Add Row Dimensions
     */
    addDimensions(): void {
        const dimension: Dimension = {
            id: new Date().getTime(),
            name: this.formControls['name'].value,
            from: this.formControls['from'].value,
            to: this.formControls['to'].value,
        };
        this.dimensions = this.dimensions.concat(dimension);
        this.platformSettingsForm?.markAsDirty();
        this.settingChange.emit(this.dimensions);
        this.formControls['name']?.setValue(null);
        this.formControls['name']?.markAsUntouched();
        this.formControls['from']?.setValue(null);
        this.formControls['to']?.setValue(null);
    }

    /**
     * Delete Dimension by id
     * @param data
     */
    deleteDimensions(id: number): void {
        this.dimensions = this.dimensions.filter((item) => item.id !== id);
        this.settingChange.emit(this.dimensions);

        this.platformSettingsForm?.markAsDirty();
    }
}
