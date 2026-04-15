import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { SDAvailabilityIncompatibilities } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-warning-incompatibilities-dialog',
    templateUrl: './warning-incompatibilities-dialog.component.html',
    imports: [MatIconModule, MatDialogModule, MatButtonModule, TranslateModule],
})
export class WarningIncompatibilitiesDialogComponent {
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: SDAvailabilityIncompatibilities,
        private dialogRef: MatDialogRef<WarningIncompatibilitiesDialogComponent>
    ) {}

    public onCloseDialog(): void {
        this.dialogRef.close(false);
    }

    public save(): void {
        this.dialogRef.close(true);
    }
}
