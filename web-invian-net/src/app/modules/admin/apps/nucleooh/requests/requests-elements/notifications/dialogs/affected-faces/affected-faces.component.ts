import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

interface AffectedFacesDialogData {
    request: Request;
    ids: number[];
}

@Component({
    selector: 'app-affected-faces',
    templateUrl: 'affected-faces.component.html',
    imports: [TranslateModule, InvianTableComponent],
})
export class AffectedFacesDialogComponent implements OnInit {
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public dataSource: Face[] = [];
    public loading = true;

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: false,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: false,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: false,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
            type: 'template',
            sortable: false,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: false,
            hide: { label: 'city.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: AffectedFacesDialogData,
        private unitFacesService: UnitFacesService
    ) {}

    ngOnInit(): void {
        this.getUnitFaces();
    }

    getUnitFaces(): void {
        const params = {
            fields: ['unit.name', 'type_face.name', 'type_unit.name', 'city.name', 'type_element'],
            ids: this.data.ids,
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
        };
        this.unitFacesService.getUnitFaces(params).subscribe({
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
