/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { Log } from '@modules/admin/dashboard/reports-log/reports-log.model';
import { ReportsLogsService } from '@modules/admin/dashboard/reports-log/reports-log.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-report-downloads',
    templateUrl: './report-downloads.component.html',
    imports: [
        MatTooltipModule,
        MatDialogModule,
        MatButtonModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianTableComponent,
    ],
})
export class ReportDownloadsComponent {
    public columns: Columns[] = [
        {
            header: { key: 'downloaded.by.name', label: 'user.label' },
            cell: 'downloaded.by.name',
            type: 'avatar',
            sortable: false,
            hide: { label: 'users.label', visible: true },
            settings: {
                avatar: (row) => {
                    if (!row.downloaded.by) return null;
                    return {
                        id: row.downloaded.by.id,
                        name: row.downloaded.by.name,
                        lastname: row.downloaded.by.lastname,
                        avatar_url:
                            row.downloaded.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.downloaded.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: [{ value: 'downloaded.by.name' }],
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'lastname', label: 'lastname.label' },
            cell: [{ value: 'downloaded.by.lastname' }],
            type: 'text',
            sortable: false,
            hide: { label: 'lastname.label', visible: true },
        },
        {
            header: { key: 'download_date', label: 'date.label' },
            cell: 'download_date',
            type: 'template',
            sortable: false,
            hide: { label: 'date.label', visible: true },
        },
    ];
    public dataSourceLogs: any[] = [];
    public isLoading = true;
    public log?: Log;
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    private logId?: number;
    private serviceParams: ServiceParams = {
        route: 'repoohrt/reports/downloads',
        params: {},
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Log,
        private reportsLogsService: ReportsLogsService
    ) {
        this.log = data;
        this.logId = data.id;
        if (this.logId) {
            this.getLogsDownload();
        }
    }

    public getParams(): QueryParams {
        const params = {
            report: this.logId,
        };
        return setParams(params);
    }

    public getLogsDownload() {
        this.reportsLogsService.getReportsLogsDownloads(this.getParams()).subscribe({
            next: (response) => {
                this.dataSourceLogs = response.data;
                this.isLoading = false;
            },
        });
    }
}
