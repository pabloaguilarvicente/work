import { Directive, EventEmitter, HostBinding, HostListener, Output } from '@angular/core';

@Directive({
    selector: '[invianDragDrop]',
    standalone: true,
})
export class InvianDragDropDirective {
    // eslint-disable-next-line @angular-eslint/no-output-on-prefix
    @Output() onFileDropped = new EventEmitter<FileList>();

    @HostBinding('style.background-color') background = '#ffffff';
    @HostBinding('style.opacity') opacity = '1';

    @HostListener('dragover', ['$event']) onDragOver(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        this.background = '#d4e8f7';
        this.opacity = '0.8';
    }

    @HostListener('dragleave', ['$event']) onDragLeave(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        this.background = '#ffffff';
        this.opacity = '1';
    }

    @HostListener('drop', ['$event']) ondrop(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        this.background = '#ffffff';
        this.opacity = '1';
        const files = event.dataTransfer?.files;
        if (files && files.length > 0) {
            this.onFileDropped.emit(files);
        }
    }
}
