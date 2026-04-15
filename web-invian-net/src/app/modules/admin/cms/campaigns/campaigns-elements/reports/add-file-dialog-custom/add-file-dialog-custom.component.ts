import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, Inject, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { InvianDragDropDirective } from '@invian/directives/drag-drop/drag-drop.directive';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';

interface AddFileDialogCustomData {
    campaignId: number;
}

@Component({
    selector: 'app-add-file-dialog-custom',
    templateUrl: './add-file-dialog-custom.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianDragDropDirective,
        InvianFileTypePipe,
        InvianMediaFilesComponent,
        InvianFileTypePipe,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
    ],
})
export class AddFileDialogCustomComponent {
    @ViewChild('fileInput', { static: false }) fileInput!: ElementRef<HTMLInputElement>;

    public loading = false;
    public formControlName = new FormControl<string | null>(null, [Validators.required, Validators.minLength(3)]);
    public file?: File | null;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<AddFileDialogCustomComponent>,
        @Inject(MAT_DIALOG_DATA) public data: AddFileDialogCustomData,
        private campaignsService: CampaignsService,
        private invianMessages: InvianMessagesService
    ) {}

    /**
     * Handle the click event on the image uploader
     * @param $event : Event - Click event
     */
    public uploadOnClick($event: Event) {
        const target = $event.target as HTMLInputElement;
        const fileList: FileList | null = target.files;

        if (!fileList) return;

        this.handleUploadFile(fileList);
    }

    /**
     * Handle the drop event on the image uploader
     * @param $event : FileList - File list
     */
    public uploadOnDrop($event: FileList) {
        if ($event.length === 0) return;

        this.handleUploadFile($event);
    }

    /**
     * Handle file uploads when you click or when you drop
     * @param fileList : FileList - File list
     */
    private handleUploadFile(fileList: FileList) {
        if (fileList.length === 0) return;

        const file = fileList[0];
        let maxSize = 0;

        switch (Files.getTypeOfMimeType(file.type)) {
            case FileTypes.video:
                maxSize = 2_147_483_648;

                if (file.size > maxSize) {
                    this.invianMessages.open({
                        message: 'file.size_limit',
                        value: Files.transformSize(maxSize),
                        type: 'warning',
                    });

                    this.delete();
                    return;
                }
                break;
            default:
                maxSize = 5_242_880;

                if (file.size > maxSize) {
                    this.invianMessages.open({
                        message: 'file.size_limit',
                        value: Files.transformSize(maxSize),
                        type: 'warning',
                    });

                    this.delete();
                    return;
                }
                break;
        }

        this.file = file;
        this.formControlName.setValue(Files.getFilename(this.file.name));
    }

    public delete(): void {
        this.file = null;
        this.formControlName.setValue(null);
        this.formControlName.markAsUntouched();
        this.fileInput.nativeElement.value = '';
    }

    public cancel(): void {
        this.matDialogRef.close();
    }

    public submit(): void {
        if (!this.file || this.formControlName.invalid || this.loading) return;

        this.loading = true;
        this.formControlName.disable();

        const formData = new FormData();
        formData.append('file', this.file);
        formData.append('name', this.formControlName.value || '');
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));
        formData.append('campaign_id', this.data.campaignId.toString());

        this.campaignsService.uploadReport(formData).subscribe({
            next: () => {
                this.matDialogRef.close(true);
            },
            error: (error: HttpErrorResponse) => {
                this.formControlName.enable();
                this.loading = false;
                this.invianMessages.error(error.error?.message || error.message);
            },
        });
    }
}
