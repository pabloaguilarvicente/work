import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-description-dialog',
    templateUrl: './description-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
    ],
})
export class DescriptionDialogComponent {
    public descriptionControl = new FormControl<string>('', [Validators.nullValidator]);

    /**
     * Constructor
     */
    constructor(private dialogRef: MatDialogRef<DescriptionDialogComponent>) {}

    public onCancel(): void {
        this.dialogRef.close(null);
    }

    public onConfirm(): void {
        if (this.descriptionControl.invalid) {
            return;
        }

        this.dialogRef.close(this.descriptionControl.value);
    }
}
