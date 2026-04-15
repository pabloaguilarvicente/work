import { UpperCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianBaseUrlPipe } from '@invian/pipes/base-url/base-url.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-downloads-history',
    templateUrl: 'downloads-history.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        UpperCasePipe,
        TranslateModule,
        InvianTableComponent,
        InvianBaseUrlPipe,
        InvianFileSizesPipe,
    ],
})
export class DownloadsHistoryDialogComponent implements OnInit {
    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'url', label: 'URL' },
            cell: 'url',
            type: 'template',
            sortable: false,
            hide: { label: 'URL', visible: true },
        },
        {
            header: { key: 'size', label: 'end_time.label' },
            cell: 'size',
            type: 'template',
            sortable: false,
            hide: { label: 'image.label', visible: true },
        },
        {
            header: { key: 'created_by', label: 'created_date.label' },
            cell: 'created_by',
            type: 'date',
            sortable: false,
            hide: { label: 'created_date.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'reports/logs',
        params: {
            fields: ['status', 'url', 'type', 'size', 'created_by'],
            contains: { fields: ['unit.name'] },
            paginate: false,
            types: 'zip',
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: PopLicence) {}

    ngOnInit(): void {
        if (!this.data.unit.face?.id) return;
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.units_faces', this.data.unit.face.id));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(sort: Sort) {
        this.sort = sort;
    }
}
