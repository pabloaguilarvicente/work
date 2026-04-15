import { DecimalPipe, LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { MeasuresService } from '@modules/admin/settings/inventory/measures/measures.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-measures-list',
    templateUrl: './measures-list.component.html',
    imports: [
        LowerCasePipe,
        DecimalPipe,
        InvianBreadCrumbComponent,
        TranslateModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class MeasuresListComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'width', label: 'measure.label' },
            cell: 'width',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'aspect_ratio', label: 'aspect_ratio.label' },
            cell: 'aspect_ratio',
            type: 'text',
            sortable: true,
            hide: { label: 'aspect_ratio.label', visible: true },
        },
        {
            header: { key: 'area', label: 'area.label' },
            cell: 'area',
            type: 'template',
            sortable: true,
            hide: { label: 'area.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'units/faces/types/measures',
        params: {
            fields: ['id', 'width', 'height', 'aspect_ratio', 'area', 'unit', 'type_unit.name', 'created_at'],
            contains: { fields: ['type_unit.name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private measureService: MeasuresService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Measure): void {
        this.router.navigate(['settings/inventory/measures/details', data.id]);
    }

    public addMeasure(): void {
        this.router.navigate(['settings/inventory/measures/details']);
    }

    public deleteMeasure(id: number): void {
        this.measureService.delete(id).subscribe({
            next: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
