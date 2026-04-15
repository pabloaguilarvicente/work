import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[unit]',
})
export class UnitDirective {
    @Input() unit = 'cm';
    constructor(private elementRef: ElementRef) {}

    transform(value: string) {
        if (!value) return this.unit;
        return value + ' ' + this.unit;
    }

    destransform(value: string) {
        if (!value) return '';
        return value.replace(this.unit, '').trim();
    }

    @HostListener('focus', ['$event.target.value'])
    deleteUnit() {
        this.elementRef.nativeElement.value = this.destransform(this.elementRef.nativeElement.value);
    }

    @HostListener('blur', ['$event.target.value'])
    change() {
        const value = this.elementRef.nativeElement.value;
        this.elementRef.nativeElement.value = this.transform(value);
    }
}
