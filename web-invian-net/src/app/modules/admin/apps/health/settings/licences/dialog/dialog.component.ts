import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { Settings } from '@modules/admin/apps/health/settings/licences/licence.models';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { get } from 'lodash-es';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [ReactiveFormsModule, MatIconModule, MatSliderModule, MatDialogModule, MatButtonModule, TranslateModule],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> implements OnInit {
    formGroup!: FormGroup;

    /**
     * constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Settings,
        private formBuilder: FormBuilder
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();
    }

    formInit(): void {
        this.formGroup = this.formBuilder.group({
            target_limit_cpu_perc: [0],
            target_limit_disk_perc: [0],
            target_limit_ram_perc: [0],
            target_limit_temp_perc: [0],
        });

        if (this.data) {
            this.formGroup.get('target_limit_cpu_perc')?.setValue(get(this.data, 'target_limit_cpu_perc', 0));
            this.formGroup.get('target_limit_disk_perc')?.setValue(get(this.data, 'target_limit_disk_perc', 0));
            this.formGroup.get('target_limit_ram_perc')?.setValue(get(this.data, 'target_limit_ram_perc', 0));
            this.formGroup.get('target_limit_temp_perc')?.setValue(get(this.data, 'target_limit_temp_perc', 0));
        }

        this.onBeforeClose();
    }

    /**
     * Subscription at closing
     */
    onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    /**
     * Close dialog
     */
    onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    save(): void {
        if (!this.formGroup.dirty) {
            return;
        }

        this.matDialogRef.close(this.formGroup.value);
    }
}
