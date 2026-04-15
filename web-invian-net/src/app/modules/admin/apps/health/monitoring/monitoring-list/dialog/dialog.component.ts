import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSliderModule } from '@angular/material/slider';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { get } from 'lodash-es';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        MatSliderModule,
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        TranslateModule,
    ],
})
export class UnitsDialogComponent extends InvianCloseDialog<UnitsDialogComponent> implements OnInit {
    public formGroup!: FormGroup;

    /**
     * constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<UnitsDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: unknown,
        private formBuilder: FormBuilder
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            target_limit_cpu_perc: [0],
            target_limit_disk_perc: [0],
            target_limit_ram_perc: [0],
            target_limit_temp_perc: [0],
        });

        if (this.data) {
            this.formGroup.get('target_limit_cpu_perc')?.setValue(get(this.data, 'options.target_limit_cpu_perc', 0));
            this.formGroup.get('target_limit_disk_perc')?.setValue(get(this.data, 'options.target_limit_disk_perc', 0));
            this.formGroup.get('target_limit_ram_perc')?.setValue(get(this.data, 'options.target_limit_ram_perc', 0));
            this.formGroup.get('target_limit_temp_perc')?.setValue(get(this.data, 'options.target_limit_temp_perc', 0));
        }

        this.onBeforeClose();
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
    // Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    public save(): void {
        if (!this.formGroup.dirty) {
            return;
        }
        this.matDialogRef.close(this.formGroup.value);
    }
}
