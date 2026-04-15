import { Pipe, PipeTransform } from '@angular/core';
import { Images, ImageSizes } from '@invian/pipes/images/images.models';

@Pipe({
    name: 'images',
    standalone: true,
})
export class InvianImagesPipe implements PipeTransform {
    /**
     *
     * @param url type string or null
     * @param format type ImageSizes
     * @returns type string
     */
    transform(url: string | null | undefined, format?: keyof typeof ImageSizes): string {
        if (!url) return '';

        return Images.format(url, format);
    }
}
