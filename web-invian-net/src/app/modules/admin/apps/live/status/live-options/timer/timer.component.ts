import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { FuseAlertComponent } from '@fuse/components/alert';
import { Timer } from '@modules/admin/apps/live/status/status.model';
import { TranslateModule } from '@ngx-translate/core';
import { BasicSelector } from '@shared/models/simple.model';

@Component({
    selector: 'app-timer',
    templateUrl: './timer.component.html',
    imports: [
        LowerCasePipe,
        ReactiveFormsModule,
        MatSelectModule,
        MatListModule,
        MatButtonModule,
        MatDialogModule,
        TranslateModule,
        FuseAlertComponent,
    ],
})
export class TimerComponent implements OnInit {
    public formGroup!: FormGroup;

    public options: BasicSelector[] = [
        {
            label: '30 s',
            value: 30,
        },
        {
            label: '1 min',
            value: 60,
        },

        {
            label: '2 min',
            value: 120,
        },
        {
            label: '5 min',
            value: 300,
        },
        {
            label: '10 min',
            value: 600,
        },
        {
            label: '15 min',
            value: 900,
        },
    ];

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Timer,
        private matDialogRef: MatDialogRef<TimerComponent, Timer>
    ) {}

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            time: new FormControl(0, [Validators.min(0)]),
        });

        if (this.data) {
            this.formGroup.patchValue(this.data);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Closes the dialog.
     */
    public close(): void {
        this.matDialogRef.close();
    }

    /**
     * Saves the form.
     */
    public save(): void {
        this.matDialogRef.close(this.formGroup.value);
    }

    public deleteTimer(): void {
        this.matDialogRef.close({ time: 0 });
    }
}
