import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

interface DialogData {
    title: string;
    layoutId: number;
}

@Component({
    selector: 'app-licences-dialog',
    templateUrl: './licences-dialog.component.html',
    imports: [MatButtonModule, MatDialogModule, MatIconModule, TranslateModule, InvianTableComponent],
})
export class LicencesDialogComponent {
    public columns: Columns[] = [
        {
            header: { key: 'licence.unit.name', label: 'unit.label' },
            cell: 'licence.unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'licence.face.type.name', label: 'face_type.label' },
            cell: 'licence.face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'licence.unit.type.name', label: 'unit_type.label' },
            cell: 'licence.unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'licence.face.type_element', label: 'element_type.label' },
            cell: 'licence.face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'licence.unit.city.name', label: 'city.label' },
            cell: 'licence.unit.city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'smart_player/licences/layouts',
        params: {
            fields: [
                'licence.unit.name',
                'licence.face.type.name',
                'licence.unit.type.name',
                'licence.face.type_element',
                'licence.unit.city.name',
            ],
        },
    };

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: DialogData) {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.layouts', this.data.layoutId));
    }
}
