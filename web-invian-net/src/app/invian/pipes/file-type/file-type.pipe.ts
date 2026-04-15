import { Pipe, PipeTransform } from '@angular/core';
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';

@Pipe({
    name: 'fileType',
    standalone: true,
})
export class InvianFileTypePipe implements PipeTransform {
    /**
     *
     * @param mimeType type string,  example: "application/pdf"
     * @returns FileTypes | null
     */
    transform(mimeType?: string | null): FileTypes | null {
        if (!mimeType) return null;

        return Files.getTypeOfMimeType(mimeType) || null;
    }
}
