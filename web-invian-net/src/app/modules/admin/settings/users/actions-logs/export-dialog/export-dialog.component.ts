import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-export-dialog',
    templateUrl: './export-dialog.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        MatDatepickerModule,
        MatDialogModule,
    ],
})
export class ExportDialogComponent {
    public maxDate = new Date();
    public dateFormControl = new FormControl(new Date(), Validators.required);

    constructor(private matDialogRef: MatDialogRef<ExportDialogComponent>) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public generateReport(): void {
        this.matDialogRef.close(Dates.format(this.dateFormControl.value, DateFormat.DATE_01));
    }
}
