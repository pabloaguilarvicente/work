import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { get } from 'lodash-es';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        TranslateModule,
        MatButtonModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        MatDialogModule,
        MatInputModule,
        InvianTrimDirective,
    ],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> implements OnInit {
    public formControl!: FormControl;

    /**
     * constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: LiveLicence
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formControl = new FormControl('', [Validators.required]);
        this.formControl.setValue(get(this.data, 'url', ''));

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
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formControl);
    }

    public save(): void {
        if (!this.formControl.dirty || this.formControl.invalid) {
            return;
        }

        this.matDialogRef.close(this.formControl.value || '');
    }
}
