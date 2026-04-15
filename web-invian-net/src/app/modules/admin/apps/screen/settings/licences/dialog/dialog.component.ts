import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { Configuration, ScreenLicence } from '@modules/admin/apps/screen/settings/licences/licence.model';
import { LicencesService } from '@modules/admin/apps/screen/settings/licences/licences.service';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { get } from 'lodash-es';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatIconModule,
        MatSliderModule,
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        TranslateModule,
    ],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> implements OnInit {
    public formGroup!: FormGroup;
    public configurations!: Configuration[];
    public configurationLoading = false;

    /**
     * constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: ScreenLicence,
        private licenceService: LicencesService
    ) {
        super();
        this.formInit();
    }

    ngOnInit(): void {
        this.getConfigurations();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Form init
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            configurations_id: new FormControl<number | null>(null, Validators.required),
            options: new FormGroup({
                target_availability: new FormControl<number>(0, [
                    Validators.min(0),
                    Validators.max(100),
                    Validators.required,
                ]),
                target_confiability: new FormControl<number>(0, [
                    Validators.min(0),
                    Validators.max(100),
                    Validators.required,
                ]),
            }),
        });

        if (this.data) {
            this.formGroup.get('configurations_id')?.setValue(get(this.data, 'configuration.id'));
            this.formGroup
                .get('options.target_availability')
                ?.setValue(get(this.data, 'options.target_availability', 0));
            this.formGroup
                .get('options.target_confiability')
                ?.setValue(get(this.data, 'options.target_confiability', 0));
        }

        this.onBeforeClose();
    }

    /**
     * Get configurations
     */
    private getConfigurations(): void {
        this.configurationLoading = true;

        const params = {
            fields: ['id', 'name'],
            paginate: false,
        };

        this.licenceService.getConfigurations(params).subscribe((response) => {
            this.configurations = response.data;

            this.configurationLoading = false;
        });
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Save
     */
    public save(): void {
        if (this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.matDialogRef.close(this.formGroup.value);
    }
}
