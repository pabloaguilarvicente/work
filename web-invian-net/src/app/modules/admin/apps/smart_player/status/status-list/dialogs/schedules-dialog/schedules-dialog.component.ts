import { NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Schedule, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { sortBy } from 'lodash-es';

interface SchedulesDialogData {
    label: string;
    sublabel: string;
    schedule: Schedule;
    date?: Date;
}

@Component({
    selector: 'app-schedules-dialog',
    templateUrl: './schedules-dialog.component.html',
    imports: [NgClass, MatButtonModule, MatIconModule, MatDialogModule, TranslateModule, InvianCallbackPipe],
})
export class SchedulesDialogComponent implements OnInit {
    public dataSource: ScheduleDay[] = [];
    public loading = false;

    public daysDictionary: Record<number, string> = {
        0: 'sunday',
        1: 'monday',
        2: 'tuesday',
        3: 'wednesday',
        4: 'thursday',
        5: 'friday',
        6: 'saturday',
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: SchedulesDialogData,
        private schedulesService: SchedulesService
    ) {}

    ngOnInit(): void {
        this.getSchedulesSegments();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSchedulesSegments(): void {
        if (!this.data.schedule.id) return;

        this.loading = true;

        this.schedulesService.getSchedulesSegments(this.data.schedule.id).subscribe({
            next: (response) => {
                const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
                this.dataSource = sortBy(response.data, (schedule) => daysOfWeek.indexOf(schedule.day));
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getCurrentDay = (day: string, daysDictionary: Record<number, string>): boolean => {
        const date = this.data.date ?? new Date();
        const currentDay = date.getDay();
        return daysDictionary[currentDay] === day;
    };
}
