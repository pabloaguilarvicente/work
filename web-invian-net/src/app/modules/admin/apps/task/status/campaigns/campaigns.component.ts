import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'task-status-campaigns',
    templateUrl: './campaigns.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressBarComponent,
        InvianProgressDateComponent,
    ],
})
export class CampaignsComponent implements OnChanges {
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'cubes/campaigns/summary/grouped',
        params: {
            fields: ['id', 'name', 'summary', 'status', 'start_date', 'finish_date'],
            contains: { fields: ['name'] },
        },
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'summary.total', label: 'work_orders.total' },
            cell: 'summary.total',
            type: 'text',
            sortable: false,
            hide: { label: 'work_orders.total', visible: true },
        },
        {
            header: { key: 'summary.finalized', label: 'advance.label' },
            cell: 'summary.finalized',
            type: 'template',
            sortable: false,
            hide: { label: 'advance.label', visible: true },
        },
    ];

    @Input() search?: string | null = null;
    @Input() rangeDate: DateRange<Date> | null = null;

    @Output() loadData = new EventEmitter<number>();

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['search']?.currentValue !== changes['search']?.previousValue) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.contains.text', changes['search']?.currentValue)
            );
        }

        if (changes['rangeDate']?.currentValue) {
            const range = changes['rangeDate']?.currentValue as DateRange<Date>;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: Dates.format(range.start, 'DATE_01'),
                    end: Dates.format(range.end, 'DATE_01'),
                })
            );
        }
    }
}
