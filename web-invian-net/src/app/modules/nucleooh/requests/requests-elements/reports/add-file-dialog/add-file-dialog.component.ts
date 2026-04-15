import { NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files, allTypes } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { RequestReport } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';

interface DialogData {
    requestId: number;
    report: RequestReport;
}
@Component({
    selector: 'app-requests-add-file-dialog',
    templateUrl: './add-file-dialog.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        TranslateModule,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianFileTypePipe,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
    ],
})
export class AddFileDialogComponent implements OnInit {
    public allowedTypes: string[] = [...allTypes];
    public fileTypes: typeof FileTypes = FileTypes;
    public file?: File | null;
    public reports: FormGroup[] = [];
    public loading = false;
    public resetUpload = new Subject<void>();

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: DialogData,
        private matDialogRef: MatDialogRef<AddFileDialogComponent>,
        private invianConfirmation: InvianConfirmationService,
        private requestsService: NucleoohRequestsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        if (this.data.report) {
            this.reports.push(
                new FormGroup({
                    file: new FormControl<File | null>(null),
                    name: new FormControl<string>(this.data.report.name!, [Validators.minLength(3)]),
                    path: new FormControl<string>(this.data.report.url!),
                    size: new FormControl<number>(this.data.report.size!),
                    type: new FormControl<string>(this.data.report.type!),
                })
            );

            this.reports[0].markAsPristine();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------
    private add(files: File[]): void {
        // If there is data, we need to reset the arts array because we are replacing the art

        if (this.data.report) this.reports = [];

        for (const key in files) {
            if (Object.prototype.hasOwnProperty.call(files, key)) {
                const file: File = files[key];
                const newArt = this.newReport(file);
                this.reports.push(newArt);
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    newArt.controls['path'].setValue(reader.result as string);
                    newArt.controls['name'].setValue(Files.getFilename(file.name));
                };
            }
        }
    }

    private newReport(file: File): FormGroup {
        return new FormGroup({
            file: new FormControl<File>(file),
            name: new FormControl<string>('', [Validators.minLength(3)]),
            path: new FormControl<string>(''),
            size: new FormControl<number>(file.size),
            type: new FormControl<string>(file.type),
        });
    }

    private editReportLog(): void {
        this.loading = true;

        this.requestsService
            .editReportLog(this.data.report.id, {
                name: this.reports[0].controls['name'].value ?? this.data.report.name,
            })
            .subscribe({
                next: (response) => {
                    this.matDialogRef.close(response.data);
                },
                error: () => {
                    this.loading = false;
                },
            });
    }

    private uploadReport(): void {
        if (!this.formsValid) return;
        this.loading = true;
        this.matDialogRef.close(this.reports);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCancel(): void {
        if (!this.formsValid || this.reports.length > 0) {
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

    public get formsValid() {
        if (this.data.report) {
            return (
                (!this.reports[0].invalid && this.reports[0].dirty) ||
                this.reports[0].controls['name'].value !== this.data.report.name
            );
        } else {
            return this.reports.every((report) => !report.invalid);
        }
    }

    public onDeleteRow(index: number): void {
        this.reports.splice(index, 1);
    }

    public onFileChange(files: File[]): void {
        if (files.length === 0) return;
        this.add(files);
    }

    public onSave(): void {
        if (this.data.report) {
            this.editReportLog();
        } else {
            this.uploadReport();
        }
    }
}
