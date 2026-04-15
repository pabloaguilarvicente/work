import { Directive, ElementRef, HostListener, Input, OnInit, Renderer2 } from '@angular/core';

@Directive({
    selector: '[inputFormatter]',
    standalone: true,
})
/**
 * Directive to format input value with a suffix.
 * @remarks The change will be only visual, the internal value will not be changed.
 */
export class InvianInputFormatterDirective implements OnInit {
    private el: HTMLInputElement;

    @Input() suffix = '';
    @Input() rounded = false;

    constructor(private elementRef: ElementRef, private renderer: Renderer2) {
        this.el = this.elementRef.nativeElement;
    }

    ngOnInit(): void {
        this.formatValue(this.el.value);
    }

    @HostListener('focus', ['$event.target.value'])
    onFocus(value: string): void {
        this.replaceValue(value);
    }

    @HostListener('blur', ['$event.target.value'])
    onBlur(value: string): void {
        this.formatValue(value);
    }

    @HostListener('input', ['$event.target.value'])
    onInput(value: string): void {
        this.replaceValue(value);
    }

    private formatValue(value: string): void {
        if (Boolean(value) && value.charAt(value.length - 1) !== this.suffix) {
            const num = this.rounded ? Math.round(parseFloat(value)) : value;

            this.renderer.setProperty(this.el, 'value', `${num}${this.suffix}`);
        }
    }

    private replaceValue(value: string): void {
        if (Boolean(value) && value.charAt(value.length - 1) === this.suffix) {
            const newValue = value.substring(0, value.length - 1);
            this.renderer.setProperty(this.el, 'value', `${newValue}`);
        }
    }
}
