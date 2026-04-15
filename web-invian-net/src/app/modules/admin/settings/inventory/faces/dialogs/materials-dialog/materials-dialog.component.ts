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
    selector: 'app-materials-dialog',
    templateUrl: './materials-dialog.component.html',
    imports: [MatButtonModule, MatIconModule, MatDialogModule, TranslateModule, InvianTableComponent],
})
export class MaterialsDialogComponent implements OnInit {
    private readonly currencyCode: string = Currencies.getCurrency();

    public columns: Columns[] = [
        {
            header: { key: 'materials.name', label: 'name.label' },
            cell: 'materials.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'materials.category_name', label: 'category.label' },
            cell: 'materials.category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'materials.cost', label: 'cost.material' },
            cell: [{ value: 'materials.cost', before: this.currencyCode + ' ' }],
            type: 'text',
            sortable: true,
            hide: { label: 'cost.label', visible: true },
        },
        {
            header: { key: 'costs.name', label: 'cost.associated' },
            cell: 'costs.name',
            type: 'text',
            sortable: true,
            hide: { label: 'cost.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'costs/materials',
        params: {
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: Face) {}

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.faces', this.data!.id));
    }
}
