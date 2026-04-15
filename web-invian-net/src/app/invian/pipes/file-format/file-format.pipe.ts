import { Pipe, PipeTransform } from '@angular/core';
import { FileFormat, Files } from '@invian/components/media-files/media-files.models';

@Pipe({
    name: 'fileFormat',
    standalone: true,
})
export class InvianFileFormatPipe implements PipeTransform {
    /**
     *
     * @param url type string,  example: "https://example.com/image.jpg"
     * @returns FileFormat | null
     */
    transform(url?: string | null): FileFormat | null {
        if (!url) return null;

        return Files.getFileFormat(url) || null;
    }
}
