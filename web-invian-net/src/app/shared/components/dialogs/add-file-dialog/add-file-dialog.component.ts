import { NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files, allTypes } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { CampaignReport } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';

@Component({
    selector: 'add-file-dialog',
    templateUrl: './add-file-dialog.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianFileTypePipe,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
    ],
})
export class AddFileDialogComponent implements OnInit {
    public allowedTypes: string[] = [...allTypes];
    public fileTypes: typeof FileTypes = FileTypes;
    public file?: File | null;
    public reports: FormGroup[] = [];
    public loading = false;
    public resetUpload = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: CampaignReport,
        private matDialogRef: MatDialogRef<AddFileDialogComponent>,
        private invianConfirmation: InvianConfirmationService
    ) {}

    ngOnInit(): void {
        if (this.data) {
            this.reports.push(
                new FormGroup({
                    file: new FormControl<File | null>(null),
                    name: new FormControl<string>(this.data.name!, [Validators.required, Validators.minLength(3)]),
                    path: new FormControl<string>(this.data.url!),
                    size: new FormControl<number>(this.data.size!),
                    type: new FormControl<string>(this.data.type!),
                })
            );
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private add(files: File[]): void {
        // If there is data, we need to reset the arts array because we are replacing the art

        if (this.data) this.reports = [];

        for (const key in files) {
            if (Object.prototype.hasOwnProperty.call(files, key)) {
                const file: File = files[key];
                const newArt = this.newReport(file);
                this.reports.push(newArt);

                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    newArt.controls['name'].setValue(Files.getFilename(file.name));
                    newArt.controls['path'].setValue(reader.result as string);
                };
            }
        }
    }

    private newReport(file: File): FormGroup {
        return new FormGroup({
            file: new FormControl<File>(file),
            name: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
            path: new FormControl<string>(''),
            size: new FormControl<number>(file.size),
            type: new FormControl<string>(file.type),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formsValid() {
        if (this.data) {
            return !this.reports[0].invalid && this.reports[0].dirty;
        } else {
            return this.reports.every((report) => !report.invalid);
        }
    }

    public onFileChange(files: File[]): void {
        if (files.length === 0) return;
        this.add(files);
    }

    public onDeleteRow(index: number): void {
        this.reports.splice(index, 1);
    }

    public onCancel(): void {
        const hasUnsavedChanges = (this.data && this.reports[0].dirty) || (!this.data && this.reports.length > 0);

        if (hasUnsavedChanges) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.reports = [];
                        this.matDialogRef.close();
                    }
                });
        } else {
            this.reports = [];
            this.matDialogRef.close();
        }
    }

    public onSave(): void {
        if (!this.formsValid) return;
        this.matDialogRef.close(this.reports);
    }
}
