import { Pipe, PipeTransform } from '@angular/core';
import { Currencies } from '@invian/pipes/currencies/currencies.models';

@Pipe({
    name: 'currencies',
    standalone: true,
})
export class InvianCurrenciesPipe implements PipeTransform {
    /**
     *
     * @param value type string or number
     * @param with_symbol type boolean
     * @returns type string
     */
    transform(value: string | number | null, with_symbol?: boolean): string {
        return Currencies.format(value, with_symbol);
    }
}
