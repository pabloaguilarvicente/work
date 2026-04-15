import { ComponentType, ConnectedPosition, Overlay, OverlayRef, PositionStrategy } from '@angular/cdk/overlay';
import { ComponentPortal, TemplatePortal } from '@angular/cdk/portal';
import {
    Directive,
    ElementRef,
    HostListener,
    OnDestroy,
    OnInit,
    TemplateRef,
    ViewContainerRef,
    input,
} from '@angular/core';
import { TOOLTIP_STYLES, TooltipType } from '@invian/directives/tooltip/tooltip.models';

@Directive({
    selector: '[invianTooltip]',
    standalone: true,
})
export class InvianTooltipDirective implements OnInit, OnDestroy {
    // Inputs
    public tooltipTemplate = input<TemplateRef<unknown> | ComponentType<unknown> | undefined>(undefined);
    public tooltipPanelClass = input<string>('');
    public tooltipType = input<TooltipType>('info');
    public tooltipMaxWidth = input<string>('max-w-80');
    public tooltipTemplateContext = input<Record<string, unknown> | undefined>(undefined);

    // private properties
    private overlayRef?: OverlayRef;
    private readonly defaultClasses = ['px-4', 'py-3', 'rounded-md', 'shadow-xl'];
    private readonly POSITION_CONFIGS: ConnectedPosition[] = [
        {
            originX: 'center',
            originY: 'bottom',
            overlayX: 'center',
            overlayY: 'top',
            offsetY: 10,
        },
        {
            originX: 'center',
            originY: 'top',
            overlayX: 'center',
            overlayY: 'bottom',
            offsetY: -10,
        },
        {
            originX: 'end',
            originY: 'center',
            overlayX: 'start',
            overlayY: 'center',
            offsetX: 10,
        },
        {
            originX: 'start',
            originY: 'center',
            overlayX: 'end',
            overlayY: 'center',
            offsetX: -10,
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private overlay: Overlay,
        private viewContainerRef: ViewContainerRef,
        private elementRef: ElementRef<HTMLElement>
    ) {}

    ngOnInit(): void {
        if (!this.hasTooltipTemplate()) {
            return;
        }
        this.initializeOverlay();
    }

    ngOnDestroy(): void {
        this.disposeOverlay();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Host listeners
    // -----------------------------------------------------------------------------------------------------

    @HostListener('mouseenter')
    public showTooltip(): void {
        if (!this.overlayRef || !this.hasTooltipTemplate()) {
            return;
        }

        const tooltipPortal = this.createTooltipPortal();
        this.overlayRef.attach(tooltipPortal);
    }

    @HostListener('mouseleave')
    public hideTooltip(): void {
        this.overlayRef?.detach();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private hasTooltipTemplate(): boolean {
        return !!this.tooltipTemplate();
    }

    private initializeOverlay(): void {
        const panelClasses = this.buildPanelClasses();

        this.overlayRef = this.overlay.create({
            positionStrategy: this.createPositionStrategy(),
            scrollStrategy: this.overlay.scrollStrategies.close(),
            panelClass: [...panelClasses, this.tooltipMaxWidth(), ...this.defaultClasses],
        });
    }

    private buildPanelClasses(): string[] {
        const customClass = this.tooltipPanelClass();

        if (customClass) {
            return this.parseCustomClasses(customClass);
        }

        return this.getTypeBasedClasses();
    }

    private parseCustomClasses(classes: string): string[] {
        return classes
            .split(' ')
            .map((className) => className.trim())
            .filter((className) => className.length > 0);
    }

    private getTypeBasedClasses(): string[] {
        const type = this.tooltipType();
        const styles = TOOLTIP_STYLES[type];

        return [styles.bg, styles.text, styles.bgDark, styles.textDark];
    }

    private createPositionStrategy(): PositionStrategy {
        return this.overlay.position().flexibleConnectedTo(this.elementRef).withPositions(this.getPositionConfigs());
    }

    private getPositionConfigs(): ConnectedPosition[] {
        return this.POSITION_CONFIGS;
    }

    private createTooltipPortal(): TemplatePortal<unknown> | ComponentPortal<unknown> {
        const template = this.tooltipTemplate()!;

        if (template instanceof TemplateRef) {
            return new TemplatePortal(template, this.viewContainerRef, this.tooltipTemplateContext());
        }

        return new ComponentPortal(template, this.viewContainerRef);
    }

    private disposeOverlay(): void {
        if (this.overlayRef) {
            this.overlayRef.dispose();
            this.overlayRef = undefined;
        }
    }
}
