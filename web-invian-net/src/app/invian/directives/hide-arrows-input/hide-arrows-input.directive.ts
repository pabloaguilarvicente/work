import { Directive, HostBinding } from '@angular/core';

/**
 * Hide Arrows on Numeric Inputs
 */
@Directive({
    selector: '[invianHideArrows]',
    standalone: true,
})
export class InvianHideArrowsInputDirective {
    @HostBinding('class') elementClass = 'hide-arrows-input';
}
