import { NgClass } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { differenceInSeconds } from 'date-fns';

@Component({
    selector: 'invian-progress-date',
    templateUrl: './progress-date.component.html',
    imports: [NgClass, MatTooltipModule, InvianDatesPipe, InvianCallbackPipe],
})
export class InvianProgressDateComponent implements OnInit {
    /**
     * The start date of the progress bar.
     */
    @Input() startDate!: string;

    /**
     * The finish date of the progress bar.
     */
    @Input() finishDate!: string;

    /**
     * If true, the progress bar will be shown. If false, the progress bar will be an static color.
     */
    @Input() showProgress = true;

    greenPartWidth = 0;
    rangeDateFormatted = '';

    ngOnInit(): void {
        if (!this.startDate || !this.finishDate) {
            return;
        }

        this.startDate = Dates.startOrEnd('start', this.startDate);
        this.finishDate = Dates.startOrEnd('end', this.finishDate);

        this.computeRangeDateFormatted();

        if (this.showProgress) {
            this.greenPartWidth = this.calculateTimeProgressPercentage(this.startDate, this.finishDate);
        } else {
            this.greenPartWidth = 0;
        }
    }

    /**
     * Calculates the percentage of the time passed between the start and finish date
     * @param start : string - Date in string format with the style 'yyyy-MM-dd 00:00:00'
     * @param finish: string - Date in string format with the style 'yyyy-MM-dd 23:59:59'
     * @returns : number - Percentage of the time passed between the start and finish date
     */
    private calculateTimeProgressPercentage(start: string, finish: string): number {
        const today = new Date();
        const startDate = new Date(start);
        const endDate = new Date(finish);

        const elapsedTime = differenceInSeconds(today, startDate);

        if (elapsedTime <= 0) return 0;

        const remainingTime = differenceInSeconds(endDate, today);

        if (remainingTime <= 0) return 100;

        const percentage: number = (elapsedTime / (elapsedTime + remainingTime)) * 100;

        return parseFloat(percentage.toFixed(2));
    }

    /**
     * Computes the range date formatted.
     * By default, it will be formatted using the short format range. It can be changed to another format
     * if the user selects it.
     */
    private computeRangeDateFormatted(): void {
        //TODO: Change this format depending on the selected format of the user

        this.rangeDateFormatted = Dates.formatRange({
            start: new Date(this.startDate),
            end: new Date(this.finishDate),
        });
    }

    public getBgClasses(end: string, width: number): string {
        let classes = 'h-full min-h-6 pl-2 py-1';

        const endDate = new Date(end);
        const today = new Date();

        if (today.getTime() > endDate.getTime()) {
            classes += ' bg-gray-300 dark:bg-gray-400';
        } else {
            classes += ' bg-success-500';
        }

        if (width === 100) {
            classes += ' rounded-2xl';
        } else {
            classes += ' rounded-l-2xl';
        }

        return classes;
    }
}
