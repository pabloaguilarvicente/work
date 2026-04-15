import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { MaterialsGroupService } from '@modules/admin/settings/general/costs/costs-elements/materials/materials-group.service';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'costs-unassigned-materials',
    templateUrl: './unassigned-materials.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianSearchOptionComponent,
    ],
})
export class UnassignedMaterialsComponent implements OnInit, OnDestroy {
    private id?: number;
    private currencyCode: string = Currencies.getCurrency();
    private onDestroy = new Subject<void>();

    public loading = false;
    public itemsLoading = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'category.name', label: 'category.label' },
            cell: 'category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'cost', label: 'cost.label' },
            cell: [{ value: 'cost', before: this.currencyCode + ' ' }],
            type: 'text',
            sortable: true,
            hide: { label: 'cost.label', visible: true },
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
        route: 'materials',
        params: {
            fields: [],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private costsService: CostsService,
        private materialGroupService: MaterialsGroupService
    ) {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.id = costs?.id;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.assigned_costs', { [this.id!]: false }));
            this.loading = false;
        });
    }

    ngOnInit(): void {
        this.materialGroupService.update.unassigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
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

    public assign(id: number): void {
        if (!this.id) return;

        this.itemsLoading.add(id);

        const params = {
            materials_id: id,
            costs_id: this.id,
        };

        this.materialGroupService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.materialGroupService.update.assigned.next();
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
