import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

interface ArtsDialogData {
    title: string;
    artId: number;
}

@Component({
    selector: 'app-campaigns-dialog',
    templateUrl: './campaigns-dialog.component.html',
    imports: [
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressDateComponent,
    ],
})
export class CampaignsDialogComponent implements OnInit {
    public columns: Columns[] = [
        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'template',
            sortable: false,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: false,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'operation.name', label: 'operation.label' },
            cell: 'operation.name',
            type: 'text',
            sortable: false,
            hide: { label: 'operation.label', visible: true },
        },
        {
            header: { key: 'campaign.start_date', label: 'range_dates.label' },
            cell: 'campaign.start_date',
            type: 'template',
            sortable: false,
            hide: { label: 'start_date.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'campaigns/arts',
        params: {
            fields: ['id', 'campaign', 'operation', 'advertiser'],
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: ArtsDialogData) {}

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.arts', this.data.artId));
    }
}
