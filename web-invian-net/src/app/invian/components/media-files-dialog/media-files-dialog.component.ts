import { Component, Inject, OnInit, ViewEncapsulation } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { FileData, FileTypes } from '@invian/components/media-files/media-files.models';
import { Images } from '@invian/pipes/images/images.models';

@Component({
    selector: 'invian-media-files-dialog',
    templateUrl: './media-files-dialog.component.html',
    styleUrls: ['./media-files-dialog.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [MatDialogModule],
})
export class InvianMediaFilesDialogComponent implements OnInit {
    public fileTypes: typeof FileTypes = FileTypes;
    public imageUrl?: string;

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: FileData) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.imageUrl = this.data.image_url;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public changeImageSize(): void {
        if (this.imageUrl) {
            this.imageUrl = Images.resize(this.imageUrl);
        }
    }
}
