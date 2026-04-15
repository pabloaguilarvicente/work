import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-costs-dialog',
    templateUrl: './costs-dialog.component.html',
    imports: [MatButtonModule, MatIconModule, MatDialogModule, TranslateModule, InvianTableComponent],
})
export class CostsDialogComponent implements OnInit {
    private readonly currencyCode = Currencies.getCurrency();

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'amount', label: 'cost.label' },
            cell: [{ value: 'amount', before: this.currencyCode + ' ' }],
            type: 'text',
            sortable: true,
            hide: { label: 'faces.label', visible: true },
        },
        {
            header: { key: 'with_materials', label: 'with_materials.label' },
            cell: 'with_materials',
            type: 'template',
            sortable: true,
            hide: { label: 'with_materials.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'costs',
        params: {
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: Face) {}

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.faces', this.data.id));
    }
}
