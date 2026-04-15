import { DecimalPipe, NgClass, NgStyle } from '@angular/common';
import { Component, ElementRef, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { TranslateModule } from '@ngx-translate/core';
import { FuseColor } from '@shared/models/color.model';

export interface ProgressBarSeries {
    color: FuseColor;
    progress?: number;
    tooltip: string;
    value: number;
}

@Component({
    selector: 'invian-progress-bar',
    templateUrl: './progress-bar.component.html',
    imports: [NgStyle, NgClass, DecimalPipe, MatTooltipModule, TranslateModule, InvianCallbackPipe],
})
export class InvianProgressBarComponent implements OnInit, OnChanges {
    /**
     * Animation settings.
     * - steps: number of steps to reach the target progress. Higher number means smoother animation.
     * - speed: speed of the animation. Lower number means faster animation.
     */
    private readonly ANIMATION_SETTINGS = {
        steps: 20,
        speed: 25,
    };

    /**
     * Whether the progress bar should be animated or not.
     */
    @Input() animated = true;
    /**
     * Color of progressbar
     */
    @Input() color: FuseColor = 'success';
    /**
     * Amount of decimals
     */
    @Input() decimals = 0;
    /**
     * Progress number
     */
    @Input() progress = 100;
    /**
     * Series of progress bar for stacked progress bar
     */
    @Input() series: ProgressBarSeries[] | null = null;
    /**
     * Type of progress bar
     * - normal: normal progress bar
     * - stacked: stacked progress bar, allows to use series input
     */
    @Input() type: 'normal' | 'stacked' = 'normal';

    public progressTransformed = 0;

    /**
     * Constructor
     */
    constructor(private el: ElementRef) {
        if (this.type === 'normal' && this.series) {
            throw new Error('ProgressBarComponent: Series input is only allowed for stacked progress bar');
        }

        if (this.type === 'stacked' && !this.series) {
            throw new Error('ProgressBarComponent: Series input is required for stacked progress bar');
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['progress']?.currentValue && !changes['progress'].firstChange) {
            if (!this.animated) {
                this.progressTransformed = this.getTransformedProgress(this.progress);
                return;
            }

            this.startAnimation();
        }
        if (changes['series']?.currentValue) {
            this.series = this.parseSeries(changes['series'].currentValue);
        }
    }

    ngOnInit(): void {
        if (!this.animated) {
            this.progressTransformed = this.getTransformedProgress(this.progress);
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    this.startAnimation();
                    observer.unobserve(this.el.nativeElement);
                }
            });
        });

        observer.observe(this.el.nativeElement);
    }

    public getStackedBgClasses(color: FuseColor, length: number, index: number): string {
        let classes = 'h-full mx-0 relative';

        switch (color) {
            case 'error':
                classes += ' bg-error-50 dark:bg-error-700';
                break;
            case 'success':
                classes += ' bg-success-50 dark:bg-success-700';
                break;
            case 'warning':
                classes += ' bg-warning-50 dark:bg-warning-700';
                break;
            case 'info':
                classes += ' bg-info-50 dark:bg-info-700';
                break;
            case 'gray':
                classes += ' bg-gray-50 dark:bg-gray-700';
                break;
        }

        if (length === 0) {
            classes += ' rounded-l';
        } else if (index === length - 1) {
            classes += ' rounded-r';
        } else if (index !== 0 && index !== length - 1) {
            classes += ' rounded-none';
        }

        return classes;
    }

    // -----------------------------------------------------------------------------------------------------
    // Private methods
    // -----------------------------------------------------------------------------------------------------
    private getTransformedProgress(value: number): number {
        if (isNaN(value)) return 0;

        return Number(value.toFixed(this.decimals));
    }

    private parseSeries(series: ProgressBarSeries[]): ProgressBarSeries[] {
        const total = series.reduce((acc, curr) => acc + curr.value, 0);
        const newSeries: ProgressBarSeries[] = [];
        series.forEach((serie) => {
            const progress = (serie.value / total) * 100;
            if (progress >= 1) {
                serie.progress = Number(progress.toFixed(this.decimals));
                newSeries.push(serie);
            }
        });

        return newSeries;
    }

    /**
     * Calculate the target progress and create an interval
     * to increment or decrement the progress until it reaches the targets,
     * then clear the interval.
     */
    private startAnimation(): void {
        let currentProgress = this.progressTransformed;
        const targetProgress = this.getTransformedProgress(this.progress);

        const difference = (targetProgress - currentProgress) / this.ANIMATION_SETTINGS.steps;
        const direction = targetProgress > currentProgress ? 1 : -1;

        const interval = setInterval(() => {
            currentProgress += difference;

            if (direction === 1 && currentProgress >= targetProgress) {
                this.progressTransformed = Number(targetProgress.toFixed(this.decimals));
                clearInterval(interval);
                return;
            }

            if (direction === -1 && currentProgress <= targetProgress) {
                this.progressTransformed = Number(targetProgress.toFixed(this.decimals));
                clearInterval(interval);
                return;
            }

            this.progressTransformed = Number(currentProgress.toFixed(this.decimals));
        }, this.ANIMATION_SETTINGS.speed);
    }
}
