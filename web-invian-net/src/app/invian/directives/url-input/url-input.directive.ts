import { Directive, ElementRef, HostListener } from '@angular/core';

/**
 * Url input text & block white space
 */
@Directive({
    selector: '[invianUrl]',
    standalone: true,
})
export class InvianUrlInputDirective {
    private previousValue?: string;

    /**
     * Constructor
     */
    constructor(private elementRef: ElementRef) {}

    /**
     * Cut Input value when http
     */
    @HostListener('input', ['$event'])
    onInput() {
        const initalValue = this.elementRef.nativeElement.value.replace(/\s+/g, '');

        if (this.previousValue !== initalValue) {
            this.previousValue = initalValue;

            if (!this.validateURL(initalValue)) {
                this.elementRef.nativeElement.value = this.previousValue;
            }
        }
    }

    private validateURL(textval: any) {
        const urlregex =
            /^(https?|ftp):\/\/([a-zA-Z0-9.-]+(:[a-zA-Z0-9.&%$-]+)*@)*((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]?)(\.(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])){3}|([a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+\.([a-zA-Z]{2}))(:[0-9]+)*(\/($|[a-zA-Z0-9.,?'\\+&%$#=~_-]+))*$/;
        return urlregex.test(textval);
    }
}
