import { Component, Inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-delete-dialog',
    templateUrl: './delete-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class DeleteDialogComponent {
    public reasonFormControl: FormControl = new FormControl('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(250),
    ]);
    public loading = false;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DeleteDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Campaign,
        private campaignsService: CampaignsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        if (!this.reasonFormControl.invalid) {
            this.matDialogRef.disableClose = true;
            this.loading = true;
            this.reasonFormControl.disable();

            const params = {
                description: `{{${this.reasonFormControl.value}}} ${this.data.description ?? ''}`,
            };
            this.campaignsService.updateCampaign(this.data.id, params).subscribe({
                next: () => {
                    this.matDialogRef.close('confirmed');
                },
                error: () => {
                    this.matDialogRef.disableClose = false;
                    this.loading = false;
                    this.reasonFormControl.enable();
                },
            });
        }
    }
}
