import { Pipe, PipeTransform } from '@angular/core';
import { Duration } from '@invian/pipes/duration/duration.model';

@Pipe({
    name: 'datesDifference',
    standalone: true,
})
export class InvianDatesDifferencePipe implements PipeTransform {
    /**
     *
     * @param end type Date | string | null
     * @param start type Date | string | null
     * @returns
     */
    transform(end?: Date | string | null, start?: Date | string | null): string {
        return Duration.convertRangeToReadableTime(start, end);
    }
}
