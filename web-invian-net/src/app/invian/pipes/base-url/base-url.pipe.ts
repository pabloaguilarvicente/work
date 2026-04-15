import { Pipe, PipeTransform } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';

@Pipe({
    name: 'baseUrl',
    standalone: true,
})
export class InvianBaseUrlPipe implements PipeTransform {
    /**
     *
     * @param url type string
     * @returns type string
     */
    transform(url: string | null | undefined): string {
        if (!url) return '';

        return BaseUrl.format(url);
    }
}
