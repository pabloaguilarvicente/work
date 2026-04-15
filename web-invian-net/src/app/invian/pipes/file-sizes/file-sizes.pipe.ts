import { Pipe, PipeTransform } from '@angular/core';
import { Files, Measures } from '@invian/components/media-files/media-files.models';
import { isNil } from 'lodash-es';

@Pipe({
    name: 'fileSizes',
    standalone: true,
})
export class InvianFileSizesPipe implements PipeTransform {
    /**
     *
     * @param value type number | string,  example: "0"
     * @returns string
     */
    transform(value: string | number | null | undefined, measure?: Measures): string {
        if (isNil(value)) return '';

        return Files.transformSize(value, measure);
    }
}
