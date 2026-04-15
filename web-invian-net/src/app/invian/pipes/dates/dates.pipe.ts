import { Pipe, PipeTransform } from '@angular/core';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';

@Pipe({
    name: 'dates',
    pure: false,
    standalone: true,
})
export class InvianDatesPipe implements PipeTransform {
    /**
     *
     * @param value type  Date | string | null
     * @param format type DateFormat
     * @returns string
     */
    transform(value: Date | string | null | undefined, format: keyof typeof DateFormat | string): string {
        if (!value) return '';

        return Dates.format(value, format);
    }
}
