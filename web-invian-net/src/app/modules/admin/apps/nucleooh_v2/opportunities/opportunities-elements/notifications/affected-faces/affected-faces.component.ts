import { AsyncPipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, Inject, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';

interface AffectedFacesDialogData {
    opportunity: Opportunity;
    ids: number[];
}

@Component({
    selector: 'app-affected-faces',
    templateUrl: './affected-faces.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        MatTooltipModule,
        MatPaginatorModule,
        MatDialogModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class AffectedFacesDialogComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public dataSource: Face[] = [];
    public loading = true;

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: AffectedFacesDialogData,
        private unitFacesService: UnitFacesService,
        public pageSizeService: PageSizeService
    ) {}

    ngAfterViewInit(): void {
        this.getUnitFaces();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getUnitFaces(): void {
        this.loading = true;

        const idsToSearch = this.pickFacesPerPage();

        const params = {
            fields: ['unit.name', 'type_face.name', 'type_unit.name', 'city.name', 'type_element', 'type_measure'],
            sort: { [this.sort.active]: this.sort.direction },
            paginate: true,
            offset: 1,
            limit: idsToSearch.length,
            ids: idsToSearch,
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

    public onPageChange(): void {
        this.getUnitFaces();
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getUnitFaces();
    }

    public pickFacesPerPage(): number[] {
        return this.data.ids.slice(
            this.matPaginator.pageIndex * this.matPaginator.pageSize,
            this.matPaginator.pageIndex * this.matPaginator.pageSize + this.matPaginator.pageSize
        );
    }
}
