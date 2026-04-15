/* eslint-disable @typescript-eslint/no-explicit-any */
import { Directive, ElementRef, Input, OnChanges, OnDestroy, Renderer2, SimpleChanges } from '@angular/core';
import { ThemeService } from '@shared/services/theme.service';

@Directive({
    selector: '[invianOverlayText]',
    standalone: true,
})
export class InvianOverlayTextDirective implements OnChanges, OnDestroy {
    /** Unused array of numbers */
    @Input() breakpoints: number[] = [];

    /** type */
    @Input() hasLabel = false;

    /** Text to display above the line */
    @Input() invianOverlayText?: string;

    private container: any;
    private overlay: any;
    private overlayTextNode!: Text;

    constructor(
        private el: ElementRef,
        private renderer: Renderer2,
        private invianThemeService: ThemeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['invianOverlayText']?.currentValue) {
            this.renderOverlay();
        }
    }

    private renderOverlay(): void {
        if (!this.container) {
            this.container = this.el.nativeElement.closest(
                !this.hasLabel ? 'mat-form-field' : '.mat-mdc-form-field-flex '
            );
        }

        if (!this.container) return;

        if (!this.overlay) {
            this.overlay = this.renderer.createElement('span');
            this.renderer.setStyle(this.overlay, 'position', 'absolute');
            this.renderer.setStyle(this.overlay, 'line-height', '10px');
            this.renderer.setStyle(this.overlay, 'top', '0');
            this.renderer.setStyle(this.overlay, 'left', '12px');
            this.renderer.setStyle(this.overlay, 'padding', '1px 0');
            this.renderer.setStyle(this.overlay, 'font-size', '10px');
            this.renderer.setStyle(this.overlay, 'background-color', this.getBackgroundColor());
            this.renderer.setStyle(this.overlay, 'z-index', '10');
            this.renderer.setStyle(this.overlay, 'transform', 'translateY(-50%)');
            this.renderer.setStyle(this.overlay, 'pointer-events', 'none');
            this.renderer.setStyle(this.overlay, 'color', '#666');

            this.overlayTextNode = this.renderer.createText(this.invianOverlayText ?? '');
            this.renderer.appendChild(this.overlay, this.overlayTextNode);
            this.renderer.appendChild(this.container, this.overlay);
        } else if (this.overlayTextNode) {
            this.renderer.setValue(this.overlayTextNode, this.invianOverlayText ?? '');
        }
    }

    private getBackgroundColor(): string {
        if (this.invianThemeService.isDarkTheme) {
            return '#1e293b';
        }
        return '#fff';
    }

    ngOnDestroy(): void {
        if (this.overlay && this.container) {
            this.renderer.removeChild(this.container, this.overlay);
        }
    }
}
