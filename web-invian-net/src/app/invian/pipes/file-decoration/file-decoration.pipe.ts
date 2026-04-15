import { Pipe, PipeTransform } from '@angular/core';
import {
    FileTypes,
    fileColor,
    fileColorTag,
    fileIcon,
    fileIconColor,
} from '@invian/components/media-files/media-files.models';

@Pipe({
    name: 'fileDecoration',
    standalone: true,
})
export class InvianFileDecorationPipe implements PipeTransform {
    /**
     * Get the color of the file type
     * @param fileType FileTypes
     * @param type 'tag' | 'bg'
     * @returns string
     */
    transform(fileType?: FileTypes | null | keyof typeof FileTypes, type?: 'tag' | 'bg' | 'icon' | 'color'): string {
        if (!fileType || !type) return '';

        if (type === 'tag') return fileColorTag[fileType] || '';

        if (type === 'bg') return fileColor[fileType] || '';

        if (type === 'color') return fileIconColor[fileType] || '';

        if (type === 'icon') return fileIcon[fileType] || '';

        return '';
    }
}
