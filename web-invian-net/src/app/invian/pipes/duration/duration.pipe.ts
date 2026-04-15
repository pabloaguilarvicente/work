import { Pipe, PipeTransform } from '@angular/core';
import { Duration, DurationOptions } from '@invian/pipes/duration/duration.model';

@Pipe({
    name: 'duration',
    standalone: true,
})
export class InvianDurationPipe implements PipeTransform {
    /**
     *
     * @param value type number | string,  example: "0"
     * @returns string
     */
    transform(value: number | string | undefined, options?: DurationOptions): string {
        return Duration.convertSecondsToReadableTime(value, options);
    }
}
