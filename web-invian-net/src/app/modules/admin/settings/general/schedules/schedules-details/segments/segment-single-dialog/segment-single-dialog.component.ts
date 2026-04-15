import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Weekdays } from '@invian/components/day-selector/day-select.model';
import { InvianDaySelectorComponent } from '@invian/components/day-selector/day-selector.component';
import { TranslateModule } from '@ngx-translate/core';

export interface SegmentSingleDialogData {
    time: string;
    days: Weekdays[];
}

@Component({
    selector: 'app-segment-single-dialog',
    templateUrl: './segment-single-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianDaySelectorComponent,
    ],
})
export class SegmentSingleDialogComponent {
    public formGroup: FormGroup;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: SegmentSingleDialogData | null,
        private matDialogRef: MatDialogRef<SegmentSingleDialogComponent>
    ) {
        this.formGroup = new FormGroup({
            time: new FormControl(data?.time, [Validators.required]),
            days: new FormControl(data?.days, [Validators.required]),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCloseDialog() {
        this.matDialogRef.close();
    }

    public save() {
        this.matDialogRef.close(this.formGroup.value);
    }
}
