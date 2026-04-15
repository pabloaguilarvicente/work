/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { Hour, ScheduleSegment } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { differenceInSeconds } from 'date-fns';

@Component({
    selector: 'app-schedules',
    templateUrl: 'schedules.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianTableComponent,
        InvianDurationPipe,
    ],
})
export class SchedulesDialogComponent implements OnInit {
    public columns: Columns[] = [
        {
            header: { key: 'day', label: 'time_system.day' },
            cell: 'day',
            type: 'template',
            sortable: false,
            hide: { label: 'time_system.day', visible: true },
        },
        {
            header: { key: 'hours', label: 'time_system.hours' },
            cell: 'hours',
            type: 'template',
            sortable: false,
            hide: { label: 'time_system.hours', visible: true },
        },

        {
            header: { key: 'totals', label: 'duration.label' },
            cell: 'totals',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'key', direction: SortDirection.DESC };
    public loading = false;
    public dataSource: any[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: PopLicence,
        private schedulesService: SchedulesService
    ) {}

    ngOnInit(): void {
        this.getSchedulesSegments();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSchedulesSegments(): void {
        if (!this.data.schedule?.id) return;

        this.loading = true;
        this.schedulesService.getSchedulesSegments(this.data.schedule.id).subscribe({
            next: (response) => {
                this.dataSource = this.computeDataSource(response.data);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private computeDataSource(data: ScheduleSegment[]): any[] {
        const dataSource: any[] = [];

        data.forEach((element: ScheduleSegment) => {
            dataSource.push({
                day: element.day,
                hours: element.hours,
                totals: element.hours.map((hour: Hour) => {
                    return differenceInSeconds(
                        new Date(`01/01/2021 ${hour.end}`),
                        new Date(`01/01/2021 ${hour.start}`)
                    );
                }),
            });
        });

        const days: Record<string, number> = {
            monday: 1,
            tuesday: 2,
            wednesday: 3,
            thursday: 4,
            friday: 5,
            saturday: 6,
            sunday: 7,
        };

        dataSource.sort((a, b) => {
            if (days[a.day] > days[b.day]) {
                return 1;
            }
            if (days[a.day] < days[b.day]) {
                return -1;
            }
            return 0;
        });

        return dataSource;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(sort: Sort) {
        this.sort = sort;
    }
}
