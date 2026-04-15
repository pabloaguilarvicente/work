import { Component, input, OnChanges, SimpleChanges } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-affected-faces-list',
    templateUrl: './affected-faces-list.component.html',
    imports: [RouterLink, MatTooltipModule, MatDialogModule, TranslateModule, InvianTableComponent],
})
export class AffectedFacesListComponent implements OnChanges {
    readonly faces = input.required<CampaignFace[]>();

    protected dataSource: CampaignFace[] = [];
    protected campaignFaces = new Map<number, CampaignFace[]>();
    public sort: Sort = { active: 'campaign.id', direction: SortDirection.DESC };

    protected readonly columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'face.measure', label: 'measure.label' },
            cell: 'face.measure',
            type: 'template',
            sortable: false,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },

        {
            header: { key: 'campaign.id', label: 'campaign.label' },
            cell: 'campaign.id',
            type: 'template',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
    ];

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['faces']) {
            this.setDataSource();
        }
    }

    private setDataSource(): void {
        // Se guarda la lista de campañas
        this.dataSource = this.faces();
    }
}
