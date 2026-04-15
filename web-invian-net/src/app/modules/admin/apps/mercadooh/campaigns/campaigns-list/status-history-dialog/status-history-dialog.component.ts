/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { StatusHistory } from '@modules/admin/apps/mercadooh/campaigns/campaigns-list/status-history-dialog/status-history.model';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-status-history-dialog',
    templateUrl: './status-history-dialog.component.html',
    imports: [MatTooltipModule, TranslateModule, InvianTableComponent],
})
export class StatusHistoryDialogComponent implements OnInit {
    public loading = false;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public columns: Columns[] = [
        {
            header: { key: 'updated.name', label: 'responsible.label' },
            cell: 'updated.name',
            type: 'avatar',
            sortable: false,
            hide: { label: 'responsible.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.updated ? row.updated.name + ' ' + row.updated.lastname : 'Invian';
                },
                avatar: (row) => {
                    if (row.updated) {
                        return {
                            id: row.updated.id,
                            name: row.updated.name,
                            lastname: row.updated.lastname,
                            avatar_url:
                                row.updated.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.updated.avatar_url,
                        };
                    } else {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }
                },
            },
        },
        {
            header: { key: 'final_status', label: 'status.label' },
            cell: 'final_status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'initial_at', label: 'start_date.label' },
            cell: 'initial_at',
            type: 'date',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'final_at', label: 'end_date.label' },
            cell: 'final_at',
            type: 'date',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
    ];
    public dataSource: StatusHistory[] = [];

    /**
     * constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: any,
        private campaignsService: CampaignsService
    ) {}

    ngOnInit(): void {
        if (this.data.campaign_id) {
            this.getCampaignStatusHistory(this.data.campaign_id);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaignStatusHistory(id: number): void {
        this.loading = true;
        const params = {
            sort: { [this.sort.active]: this.sort.direction },
        };
        this.campaignsService.getCampaignStatusHistory(id, params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
