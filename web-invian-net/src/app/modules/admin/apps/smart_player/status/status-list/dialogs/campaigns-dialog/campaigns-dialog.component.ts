import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-campaigns-dialog',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatIconModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressDateComponent,
    ],
    templateUrl: './campaigns-dialog.component.html',
})
export class CampaignsDialogComponent implements OnInit {
    public columns: Columns[] = [
        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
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
            header: { key: 'campaign.operation.name', label: 'operation.label' },
            cell: 'campaign.operation.name',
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
        route: 'campaigns/units/faces',
        params: {
            fields: [],
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: SmartPlayerLicence) {}

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.faces', this.data.face.id));
    }
}
