import { Directive, ElementRef, HostListener } from '@angular/core';

/**
 * Trim input text & block white space
 */
@Directive({
    selector: '[invianTrim]',
    standalone: true,
})
export class InvianTrimDirective {
    /**
     * Constructor
     */
    constructor(private elementRef: ElementRef) {}

    @HostListener('input', ['$event'])
    onInputChange() {
        this.trimValue();
    }

    /**
     * Trim Value
     */
    private trimValue() {
        // get the start and end of the selection
        const start = this.elementRef.nativeElement.selectionStart;
        const end = this.elementRef.nativeElement.selectionEnd;

        // replace all spaces
        this.elementRef.nativeElement.value = this.elementRef.nativeElement.value.replace(/\s+/g, '');

        // updated the selection
        this.elementRef.nativeElement.setSelectionRange(start, end);
    }
}
