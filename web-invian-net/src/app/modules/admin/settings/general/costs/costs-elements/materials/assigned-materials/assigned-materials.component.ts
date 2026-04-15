import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';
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
    selector: 'costs-assigned-materials',
    templateUrl: './assigned-materials.component.html',
    imports: [MatButtonModule, MatStepperModule, TranslateModule, InvianSearchOptionComponent, InvianTableComponent],
})
export class AssignedMaterialsComponent implements OnInit, OnDestroy {
    @Input() isEditionMode = false;

    @Output() resultsLength = new EventEmitter<number>();

    private id?: number;
    private currencyCode: string = Currencies.getCurrency();
    private onDestroy = new Subject<void>();

    public loading = false;

    public columns: Columns[] = [
        {
            header: { key: 'materials.name', label: 'name.label' },
            cell: 'materials.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'materials.category.name', label: 'category.label' },
            cell: 'materials.category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'materials.cost', label: 'cost.label' },
            cell: [{ value: 'materials.cost', before: this.currencyCode + ' ' }],
            type: 'text',
            sortable: true,
            hide: { label: 'cost.label', visible: true },
        },
        {
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'costs/materials',
        params: {
            fields: ['id', 'materials.name', 'materials.cost', 'materials.category.name'],
            contains: { fields: ['materials.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private materialGroupService: MaterialsGroupService,
        private costsService: CostsService,
        private invianMessages: InvianMessagesService
    ) {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.id = costs?.id;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.costs', this.id));
            this.loading = false;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.materialGroupService.update.assigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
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

    public onDeleteRow(id: number): void {
        this.materialGroupService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.materialGroupService.update.unassigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
