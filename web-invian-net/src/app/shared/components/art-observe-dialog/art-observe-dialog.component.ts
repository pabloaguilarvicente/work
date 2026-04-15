import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'art-observe-dialog',
    templateUrl: './art-observe-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class ArtObserveDialogComponent {
    public formGroup!: FormGroup;

    /**
     * Constructor
     */
    constructor(public dialogRef: MatDialogRef<ArtObserveDialogComponent>) {
        this.initForm();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm() {
        this.formGroup = new FormGroup({
            observation: new FormControl<string | null>(null, Validators.required),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        this.dialogRef.close(this.formGroup.get('observation')?.value);
    }
}
