import { NgClass } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FileTypes, Files, typeImage, typeVideo, typeZip } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';

export interface EditSimpleArtData {
    name: string;
    description: string | null;
    type: FileTypes;
    size: number;
    path: string;
    duration: number;
    media_id?: number;
    editMode: 'total' | 'partial' | 'none';
    viewDescription?: boolean;
}

@Component({
    selector: 'app-edit-simple-art-dialog',
    templateUrl: './edit-simple-art-dialog.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianUploadComponent,
    ],
})
export class EditSimpleArtDialogComponent extends InvianCloseDialog<EditSimpleArtDialogComponent> {
    public formGroup!: FormGroup;
    public loading = false;
    public allowedTypes = [...typeImage, ...typeVideo, ...typeZip];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: EditSimpleArtData,
        private matDialogRef: MatDialogRef<EditSimpleArtDialogComponent>
    ) {
        super();
        this.initForm();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>(this.data.name, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(this.data.description, [Validators.minLength(3)]),
            duration: new FormControl<number | null>(this.data.duration),
            file: new FormControl<File | null>({ value: null, disabled: true }),
        });

        switch (this.data.editMode) {
            case 'total':
                this.formGroup.enable();
                break;
            case 'partial':
                break;
            case 'none':
                this.formGroup.disable();
                break;
        }

        this.onBeforeClose();
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFileChange(files: File[]): void {
        if (files.length === 0) return;

        const file = files[0];
        this.formGroup.controls['file'].setValue(file);
        this.formGroup.controls['file'].markAsDirty();

        if (Files.getTypeOfMimeType(file.type) === FileTypes.video) {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                Files.getVideoDuration(reader.result as string, file.name).subscribe((duration) => {
                    this.formGroup.controls['duration'].setValue(duration);
                    this.formGroup.controls['duration'].updateValueAndValidity();
                });
            };
        }
    }

    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    public save(): void {
        if (this.loading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.matDialogRef.close(this.formGroup.value);
    }
}
