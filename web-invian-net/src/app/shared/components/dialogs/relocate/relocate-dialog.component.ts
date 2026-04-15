import { Component, Inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';

interface RelocateData {
    position: number;
    total: number;
}

@Component({
    selector: 'app-relocate-dialog',
    templateUrl: './relocate-dialog.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class RelocateDialogComponent {
    public positionForm = new FormControl('', [
        Validators.required,
        Validators.pattern('[-+]?([0-9]*.[0-9]+|[0-9]+)'),
        Validators.min(1),
        Validators.max(this.data.total),
        this.validatePosition.bind(this),
    ]);

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: RelocateData) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private validatePosition(control: FormControl): ValidationErrors | null {
        const position = control.value;
        if (position === this.data.position) {
            return { samePosition: true };
        }
        return null;
    }
}
