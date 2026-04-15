import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FacesService } from '@modules/admin/settings/general/costs/costs-elements/faces/faces.service';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'costs-unassigned-faces',
    templateUrl: './unassigned-faces.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        MatTooltipModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedFacesComponent implements OnInit, OnDestroy {
    @Input() public search!: string;

    private id?: number;
    private onDestroy = new Subject<void>();

    public loading = false;
    public itemsLoading = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'type_measure', label: 'dimension.label' },
            cell: 'type_measure',
            type: 'template',
            sortable: true,
            hide: { label: 'dimension.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'units/faces',
        params: {
            fields: [
                'id',
                'type_element',
                'type_face.name',
                'type_face.id',
                'city',
                'unit',
                'type_unit.name',
                'type_unit.id',
                'type_measure',
            ],
            contains: { fields: ['unit.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private costsService: CostsService,
        private facesGroupService: FacesService
    ) {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.id = costs?.id;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.assigned_costs', { [this.id!]: false }));
            this.loading = false;
        });
    }

    ngOnInit() {
        this.facesGroupService.update.unassigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public assign(id: number) {
        if (!this.id) return;

        this.itemsLoading.add(id);

        const params = {
            units_faces_id: id,
            costs_id: this.id,
        };

        this.facesGroupService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.facesGroupService.update.assigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
                this.itemsLoading.delete(id);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
                this.itemsLoading.delete(id);
            },
        });
    }
}
