import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subYears } from 'date-fns';

@Component({
    selector: 'campaign-import-history',
    templateUrl: './import-history.component.html',
    standalone: true,
    imports: [
        NgClass,
        InvianTableComponent,
        MatTooltipModule,
        TranslateModule,
        MatIconModule,
        InvianFileDecorationPipe,
    ],
})
export class ImportHistoryComponent {
    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'created_by.name', label: 'created_by.label' },
            cell: 'created_by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.created_by) return null;
                    return row.created_by.name + ' ' + row.created_by.lastname;
                },
                avatar: (row) => {
                    if (!row.created_by) return null;
                    return {
                        id: row.created_by.id,
                        name: row.created_by.name,
                        lastname: row.created_by.lastname,
                        avatar_url:
                            row.created_by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.created_by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },

        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
    ];
    public resultLength = 0;
    public serviceParams: ServiceParams = {
        route: 'queue_processes',
        params: {
            contains: { fields: ['name'] },
            start: `${Dates.format(subYears(new Date(), 1), DateFormat.DATE_01)}${
                DateFormat.START_HOUR
            }${Dates.getTimeZone()}`,
            end: `${Dates.format(new Date(), DateFormat.DATE_01)}${DateFormat.END_HOUR}${Dates.getTimeZone()}`,
        },
    };
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }
}
