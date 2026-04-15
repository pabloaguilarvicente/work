import { Pipe, PipeTransform } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';

@Pipe({
    name: 'noCache',
    standalone: true,
})
export class InvianNoCachePipe implements PipeTransform {
    /**
     *
     * @param value type string | null
     * @returns string
     */
    transform(value: string | null): string {
        if (!value) return '';

        return BaseUrl.noCache(value);
    }
}
