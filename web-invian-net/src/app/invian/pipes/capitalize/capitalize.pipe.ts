import { Pipe, PipeTransform } from '@angular/core';
import { capitalize } from '@invian/pipes/capitalize/capitalize.models';

@Pipe({
    name: 'capitalize',
    standalone: true,
})
export class InvianCapitalizePipe implements PipeTransform {
    /**
     *
     * @param word type string
     * @param all type boolean
     * @returns
     */
    transform(word: string, all = true): string {
        return capitalize(word, all);
    }
}
