import { Directive, ElementRef, Input, OnInit } from '@angular/core';

@Directive({
    selector: '[invianAutofocus]',
    standalone: true,
})
export class InvianAutofocusDirective implements OnInit {
    @Input() invianAutofocus = true;

    constructor(private element: ElementRef) {}

    ngOnInit(): void {
        if (this.invianAutofocus) {
            Promise.resolve().then(() => this.element.nativeElement.focus());
        }
    }
}
