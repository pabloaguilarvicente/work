import { Pipe, PipeTransform } from '@angular/core';
import { getContrastingColor, isColor } from './color.model';

@Pipe({
    name: 'contrastColor',
    standalone: true,
})
export class InvianContrastColorPipe implements PipeTransform {
    transform(value: string): string {
        if (!isColor(value)) {
            return value;
        }

        return getContrastingColor(value);
    }
}
