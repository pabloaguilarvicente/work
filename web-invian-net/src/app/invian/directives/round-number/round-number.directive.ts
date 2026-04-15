import { Directive, ElementRef, HostListener, OnInit, Renderer2 } from '@angular/core';

@Directive({
    selector: '[invianRoundNumber]',
    standalone: true,
})
export class InvianRoundNumberDirective implements OnInit {
    private el: HTMLInputElement;

    constructor(private elementRef: ElementRef, private renderer: Renderer2) {
        this.el = this.elementRef.nativeElement;
    }

    ngOnInit(): void {
        this.formatValue(this.el.value);
    }

    @HostListener('blur', ['$event.target.value'])
    onBlur(value: string): void {
        this.formatValue(value);
    }
    private formatValue(value: string): void {
        const num = parseFloat(value);

        if (isNaN(num)) {
            this.renderer.setProperty(this.el, 'value', '');
        } else {
            this.renderer.setProperty(this.el, 'value', `${Math.round(num)}`);
        }
    }
}
