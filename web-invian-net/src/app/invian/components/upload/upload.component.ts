import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnChanges,
    Output,
    SimpleChanges,
    ViewChild,
    booleanAttribute,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, typeImage } from '@invian/components/media-files/media-files.models';
import { ImageProperty } from '@invian/components/upload/upload.model';
import { InvianDragDropDirective } from '@invian/directives/drag-drop/drag-drop.directive';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { ImageSizes } from '@invian/pipes/images/images.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';

@Component({
    selector: 'invian-upload',
    templateUrl: './upload.component.html',
    styleUrls: ['./upload.component.scss'],
    imports: [
        NgClass,
        MatTooltipModule,
        MatIconModule,
        MatButtonModule,
        DragDropModule,
        TranslateModule,
        InvianDragDropDirective,
        InvianFileSizesPipe,
        InvianMediaFilesComponent,
        InvianMediaFilesComponent,
    ],
})
export class InvianUploadComponent implements OnChanges, AfterViewInit {
    /**
     * Accepted file types
     */
    @Input() accept: string[] = [...typeImage];

    /**
     * Indicates if the images has to have an option to remove them
     */
    @Input() clearable = false;

    /**
     * Whether the upload is disabled or not
     */
    @Input({ transform: booleanAttribute }) disabled = false;

    /**
     * Indicates if the images has to have an option to move them
     */
    @Input() draggable = false;

    /**
     * Default images to show
     */
    @Input() defaultImages?: string | string[] | null;

    /**
     * Label of the upload button
     */
    @Input() label = 'file.upload';

    /**
     * Description of drag and drop
     */
    @Input() description?: string | null = null;

    /**
     * Max number of files
     */
    @Input() max?: number;

    /**
     * Max size in bytes
     */
    @Input() maxSize = 2_097_152;

    /**
     * Indicates if the images has to have an option to maximize them
     */
    @Input() maximizable = false;

    /**
     * Tamaño de la imagen (input configurable)
     */
    @Input() size?: keyof typeof ImageSizes | ImageSizes;

    /**
     * Whether the user can upload multiple files or not
     */
    @Input() multiple = false;

    /**
     * Subject to update the component
     */
    @Input() reset?: Subject<void>;

    /**
     * Type of the upload button
     */
    @Input() type: 'button' | 'dragDrop' = 'dragDrop';

    /**
     * If dragDrop type is used, shows image preview
     */
    @Input() showPreview = true;

    /**
     * If dragDrop type is used and showPreview is true, indicates if a tooltip with image properties has to be shown
     */
    @Input() showImageProperties = true;

    /**
     * If dragDrop type is used, shows an overlay to indicates that you can drop files
     */
    @Input() showOverlay = false;

    /**
     * Emits the files selected
     */
    @Output() fileChange: EventEmitter<File[]> = new EventEmitter<File[]>();

    /**
     * Emits the index of the image deleted
     */
    @Output() deleteChange: EventEmitter<number> = new EventEmitter<number>();

    @ViewChild('fileInput', { static: false }) fileInput!: ElementRef<HTMLInputElement>;

    private files: File[] = [];
    public imageProperties: ImageProperty[] = [];

    /**
     * constructor
     */
    constructor(private invianMessages: InvianMessagesService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['defaultImages']?.currentValue) {
            const imageProperties: ImageProperty[] = [];

            // If the default images is an array, we have to iterate over it
            if (Array.isArray(this.defaultImages)) {
                this.defaultImages.forEach((imageUrl: string) => {
                    if (imageUrl || !imageUrl.includes('no-image')) {
                        imageProperties.push({
                            previewUrl: BaseUrl.noCache(BaseUrl.format(imageUrl)),
                            name: Files.getFilename(imageUrl),
                            size: null,
                            type: Files.getType(imageUrl),
                            open: new Subject<void>(),
                        });
                    }
                });
            }

            // If the default images is a string, we have to add it to the array
            if (typeof this.defaultImages === 'string') {
                const imageUrl = this.defaultImages;
                if (imageUrl && !imageUrl.includes('no-image')) {
                    imageProperties.push({
                        previewUrl: BaseUrl.noCache(BaseUrl.format(imageUrl)),
                        name: Files.getFilename(imageUrl),
                        size: null,
                        type: Files.getType(imageUrl),
                        open: new Subject<void>(),
                    });
                }
            }

            this.imageProperties = imageProperties;
        }
    }

    ngAfterViewInit(): void {
        this.reset?.subscribe(() => {
            this.files = [];
            this.imageProperties = [];
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle file uploads when you click or when you drop
     * @param fileList : FileList - File list
     */
    private handleUploadFile(fileList: FileList) {
        for (let i = 0; i < fileList.length; i++) {
            const file = fileList.item(i);

            if (!file) continue;

            const fileExtension = Files.getExtension(file.name) ?? '';

            if (!Files.validateFileType(file, this.accept)) {
                this.invianMessages.open({
                    message: 'file.not_allowed',
                    value: fileExtension.slice(1).toUpperCase(),
                    type: 'warning',
                });
                continue;
            }

            if (file.size > this.maxSize) {
                this.invianMessages.open({
                    message: 'file.size_limit',
                    value: Files.transformSize(this.maxSize),
                    type: 'warning',
                });
                continue;
            }

            if (this.imageProperties.length > 0 && !this.multiple) {
                this.files = [];
                this.imageProperties = [];
            }

            if (this.multiple && this.max && this.imageProperties.length >= this.max) {
                this.invianMessages.open({
                    message: 'files.max_limit',
                    value: this.max,
                    type: 'error',
                });
                continue;
            }

            this.files.push(file);

            this.setImageProperties(file);
        }

        this.fileChange.emit(this.files);

        this.files = [];

        setTimeout(() => {
            if (this.fileInput) this.fileInput.nativeElement.value = '';
        });
    }

    /**
     * Set name, size and type of the image
     * @param file : File - File to preview
     */
    private setImageProperties(file: File) {
        if (file) {
            let name = file.name.substring(0, file.name.lastIndexOf('.'));

            if (name.length > 20) {
                name = name.substring(0, 20) + '...';
            }

            this.imageProperties.push({
                previewUrl: '',
                name: name,
                size: file.size,
                type: Files.getTypeOfMimeType(file.type),
                open: new Subject<void>(),
            });

            this.previewImage(file, this.imageProperties.length - 1);
        }
    }

    /**
     * Show a image preview
     * @param file : File - File to preview
     */
    private previewImage(file: File, index: number) {
        const reader = new FileReader();

        reader.onload = (e: ProgressEvent<FileReader>) => {
            if (!e.target) return;
            this.imageProperties[index].previewUrl = e.target.result as string;
        };

        reader.readAsDataURL(file);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public drop(event: CdkDragDrop<string[]>) {
        moveItemInArray(this.imageProperties, event.previousIndex, event.currentIndex);
        moveItemInArray(this.files, event.previousIndex, event.currentIndex);
        this.fileChange.emit(this.files);
    }

    public maximizeImage(mouse: MouseEvent, open: Subject<void>) {
        mouse.stopPropagation();
        open.next();
    }

    /**
     *
     * @param mouse - Mouse event
     * @param index - Index of the image to remove
     */
    public removeImage(mouse: MouseEvent, index: number) {
        mouse.stopPropagation();

        if (this.files[index]) {
            this.files.splice(index, 1);
        }

        this.imageProperties.splice(index, 1);
        this.deleteChange.emit(index);
    }

    /**
     * Handle the click event on the image uploader
     * @param $event : Event - Click event
     */
    public uploadOnClick($event: Event) {
        const target = $event.target as HTMLInputElement;
        const fileList: FileList | null = target.files;

        if (!fileList || this.disabled) return;

        this.handleUploadFile(fileList);
    }

    /**
     * Handle the drop event on the image uploader
     * @param $event : FileList - File list
     */
    public uploadOnDrop($event: FileList) {
        if ($event.length === 0 || this.disabled) return;
        this.handleUploadFile($event);
    }
}
