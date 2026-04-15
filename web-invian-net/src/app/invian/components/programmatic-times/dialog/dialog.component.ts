import { Component, Inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Weekdays, getOutOfRangeDays, getWeekDays } from '@invian/components/day-selector/day-select.model';
import {
    ProgrammaticTimeSegmentData,
    ProgrammaticTimesComponent,
} from '@invian/components/programmatic-times/programmatic-times.component';
import { DateRange } from '@invian/pipes/dates/dates.models';
import { ArtSchedule } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule } from '@ngx-translate/core';
import { differenceInDays } from 'date-fns';

export interface ProgrammaticTimesDialogData {
    range: DateRange<string>;
    subtitle: string;
    dayConfig: Partial<ScheduleDay>[];
    segmentData: ProgrammaticTimeSegmentData[];
    disabled: boolean;
}

export interface ProgrammaticTimesDialogResult {
    spread?: boolean;
    data: Pick<ArtSchedule, 'id' | 'days' | 'times'>[] | undefined;
}

@Component({
    selector: 'invian-programmatic-times-dialog',
    templateUrl: './dialog.component.html',
    imports: [ProgrammaticTimesComponent, MatIconModule, MatDialogModule, TranslateModule, MatButtonModule],
})
export class ProgrammaticTimesDialogComponent {
    public outOfRange? = new Set<Weekdays>();
    public readonly weekdays = getWeekDays();

    public readonly programmaticComponent = viewChild(ProgrammaticTimesComponent);

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ProgrammaticTimesDialogData,
        public matDialogRef: MatDialogRef<ProgrammaticTimesDialogComponent, ProgrammaticTimesDialogResult>
    ) {
        if (!data.range) return;
        if (differenceInDays(new Date(data.range.end), new Date(data.range.start)) >= 6) return;

        this.outOfRange = new Set<Weekdays>(getOutOfRangeDays(this.weekdays, data.range));
    }

    public onCancel(): void {
        this.matDialogRef.close();
    }

    public onSave(event: Pick<ArtSchedule, 'id' | 'days' | 'times'>[]): void {
        this.matDialogRef.close({
            data: event,
        });
    }

    public onSpreadSettings(): void {
        if (!this.programmaticComponent()) return;
        const currentEvents = this.programmaticComponent()!.groupEvents();
        this.matDialogRef.close({
            spread: true,
            data: currentEvents,
        });
    }
}
