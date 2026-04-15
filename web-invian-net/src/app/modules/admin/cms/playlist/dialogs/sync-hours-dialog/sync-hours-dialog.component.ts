/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgStyle } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { TranslateModule } from '@ngx-translate/core';

interface HourEntry {
    hour: string;
    synced: boolean;
    failed: boolean;
    pending: boolean;
}

interface SyncHoursDialogData {
    date: Date;
    unit: any;
    hourEntries: HourEntry[];
}

@Component({
    selector: 'sync-hours-dialog',
    templateUrl: './sync-hours-dialog.component.html',
    imports: [
        NgClass,
        NgStyle,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        TranslateModule,
        InvianDatesPipe,
    ],
})
export class SyncHoursDialogComponent implements OnInit {
    public hourEntries: HourEntry[] = [];

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: SyncHoursDialogData,
        private matDialogRef: MatDialogRef<SyncHoursDialogComponent>
    ) {}

    ngOnInit(): void {
        this.hourEntries = this.data.hourEntries;
    }

    public closeDialog(): void {
        this.matDialogRef.close();
    }

    public get syncedCount(): number {
        return this.hourEntries.filter((e) => e.synced).length;
    }

    public get failedCount(): number {
        return this.hourEntries.filter((e) => e.failed).length;
    }

    public get pendingCount(): number {
        return this.hourEntries.filter((e) => e.pending).length;
    }
}
