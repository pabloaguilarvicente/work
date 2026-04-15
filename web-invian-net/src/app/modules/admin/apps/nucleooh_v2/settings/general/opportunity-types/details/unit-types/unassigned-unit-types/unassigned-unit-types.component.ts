import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunityTypesUnitTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/unit-types/unit-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-unassigned-unit-types',
    templateUrl: './unassigned-unit-types.component.html',
    standalone: true,
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedUnitTypesComponent implements OnChanges, OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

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
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/units/types',
        params: {
            fields: ['id', 'name', 'description'],
            contains: { fields: ['name'] },
        },
    };
    public loading = true;
    public itemsLoading = new Set<number>();

    @Input() public id?: number;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private opportunityTypesUnitTypesService: OpportunityTypesUnitTypesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.opportunityTypesUnitTypesService.update.unassigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['id']?.currentValue) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.assigned_opportunity_types', { [this.id!]: false })
            );
            this.loading = false;
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onAddRow(id: number): void {
        this.itemsLoading.add(id);
        const params = {
            opportunity_types_id: this.id,
            types_units_id: id,
        };
        this.opportunityTypesUnitTypesService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.opportunityTypesUnitTypesService.update.assigned.next();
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
