import { NgClass } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { getSizeDialog } from '@invian/components/media-files-dialog/media-files-dialog.models';
import { InvianMediaFilesDialogService } from '@invian/components/media-files-dialog/media-files-dialog.service';
import { AspectRatio, FileData, FileModes, FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { ImageSizes, Images } from '@invian/pipes/images/images.models';
import { Subject } from 'rxjs';

@Component({
    selector: 'invian-media-file',
    templateUrl: './media-files.component.html',
    imports: [NgClass],
})
export class InvianMediaFilesComponent implements OnChanges, AfterViewInit {
    @ViewChild('media_file') mediaFile!: ElementRef<HTMLImageElement>;

    public fileTypes: typeof FileTypes = FileTypes;
    public fileData = new FileData();
    public native = false;

    public styles = new Map<string, string>([
        [FileModes.contain, 'h-full w-full object-contain'],
        [FileModes.cover, 'h-full w-full object-cover aspect-square'],
        [FileModes.avatar, 'h-full w-auto rounded-full object-cover aspect-square'],
    ]);

    @Input() path: string | null | undefined = '';
    @Input() type?: keyof typeof FileTypes | FileTypes | null;
    @Input() size?: keyof typeof ImageSizes | ImageSizes;
    @Input() aspectRatio?: AspectRatio<number>;
    @Input() maximizable = false;
    @Input() cacheable = false;
    @Input() rounded = false;
    @Input() mode: keyof typeof FileModes = FileModes.contain;
    @Input() open: Subject<void> = new Subject<void>();
    @Input() autoStart = false;

    /**
     * constructor
     */
    constructor(
        private domSanitizer: DomSanitizer,
        private invianMediaFilesDialogService: InvianMediaFilesDialogService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges) {
        if ('path' in changes) {
            this.setFileData();
        }
    }

    ngAfterViewInit(): void {
        this.open.subscribe(() => {
            this.onMediaFileDialog();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Gets the necessary parameters from the file
     */
    private setFileData(): void {
        this.native = BaseUrl.isBase64(this.path);

        if (this.type) {
            this.fileData.type = this.type;
        } else {
            this.fileData.type = Files.getType(this.path) ?? this.fileTypes.image;
        }

        if (this.native) {
            this.fileData.image_url = this.path || '';
            this.fileData.video_url = this.path || '';
            return;
        }

        let imageFullPath = '';

        switch (this.fileData.type) {
            case FileTypes.image:
                imageFullPath = BaseUrl.format(Images.resize(this.path, this.size));

                if (this.cacheable) {
                    imageFullPath = BaseUrl.noCache(imageFullPath);
                }

                this.fileData.image_url = imageFullPath;
                break;
            case FileTypes.video:
                this.fileData.video_url = BaseUrl.format(this.path);
                this.fileData.image_url = BaseUrl.format(
                    Images.resize(Files.setExtension(this.path, '.jpg'), this.size)
                );
                this.fileData.gif_url = BaseUrl.format(Files.setExtension(this.path, '.gif'));
                break;
            case FileTypes.html:
                this.fileData.image_url = BaseUrl.format(Files.htmltoImage(this.path));
                this.fileData.safe_url = this.domSanitizer.bypassSecurityTrustResourceUrl(BaseUrl.format(this.path));
                break;
            case FileTypes.sequence:
                this.fileData.image_url = BaseUrl.format(Images.resize(this.path, this.size));
                break;
            case FileTypes.carousel:
                this.fileData.image_url = BaseUrl.format(Images.resize(this.path, this.size));
                break;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Shows the preview
     */
    public showPreview(): void {
        if (!this.aspectRatio) {
            this.aspectRatio = new AspectRatio<number>(
                this.mediaFile.nativeElement.naturalWidth,
                this.mediaFile.nativeElement.naturalHeight
            );
        }

        if (this.fileData.gif_url) {
            this.mediaFile.nativeElement.src = this.fileData.gif_url;
        }
    }

    /**
     * Hides the preview
     */
    public hidePreview(): void {
        if (this.fileData.image_url) {
            this.mediaFile.nativeElement.src = this.fileData.image_url;
        }
    }

    /**
     * Opens the media file dialog
     */
    public onMediaFileDialog(event?: MouseEvent): void {
        event?.stopPropagation();

        if (!this.path) return;

        if (
            ![FileTypes.image, FileTypes.video, FileTypes.html].includes(this.fileData.type as FileTypes) ||
            (this.fileData.type === FileTypes.html && this.native)
        ) {
            return;
        }

        if (!this.aspectRatio) {
            this.aspectRatio = new AspectRatio<number>(
                this.mediaFile.nativeElement.naturalWidth || this.mediaFile.nativeElement.clientWidth,
                this.mediaFile.nativeElement.naturalHeight || this.mediaFile.nativeElement.clientHeight
            );
        }

        const dialogParams = getSizeDialog(this.aspectRatio);

        this.invianMediaFilesDialogService.open(this.fileData, dialogParams);
    }
}
