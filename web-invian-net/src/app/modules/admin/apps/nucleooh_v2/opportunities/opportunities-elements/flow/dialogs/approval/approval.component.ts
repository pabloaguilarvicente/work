/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-approval',
    templateUrl: './approval.component.html',
    imports: [MatButtonModule, MatIconModule, MatDialogModule, TranslateModule],
})
export class OpportunityFlowApprovalComponent {
    constructor(
        private matDialoRef: MatDialogRef<OpportunityFlowApprovalComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {}

    public approve(): void {
        this.matDialoRef.close(true);
    }
}
