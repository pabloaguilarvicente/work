import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { InvianMediaFilesDialogComponent } from '@invian/components/media-files-dialog/media-files-dialog.component';
import { FileData, FileDimension } from '@invian/components/media-files/media-files.models';

@Injectable({
    providedIn: 'root',
})
export class InvianMediaFilesDialogService {
    constructor(private matDialog: MatDialog) {}

    open(fileData: FileData, dialogParams?: FileDimension<string>): MatDialogRef<InvianMediaFilesDialogComponent> {
        // Open the dialog
        return this.matDialog.open(InvianMediaFilesDialogComponent, {
            autoFocus: false,
            width: dialogParams?.width,
            height: dialogParams?.height,
            maxWidth: 'none',
            data: fileData,
            panelClass: 'invian-media-files-dialog',
        });
    }
}
