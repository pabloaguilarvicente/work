import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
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
    selector: 'app-assigned-unit-types',
    templateUrl: './assigned-unit-types.component.html',
    standalone: true,
    imports: [TranslateModule, InvianSearchOptionComponent, InvianTableComponent],
})
export class AssignedUnitTypesComponent implements OnChanges, OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public loading = true;
    public columns: Columns[] = [
        {
            header: { key: 'unit_type.name', label: 'name.label' },
            cell: 'unit_type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'unit_type.description', label: 'description.label' },
            cell: 'unit_type.description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/opportunity_types/unit_types',
        params: {
            fields: ['id', 'unit_type.id', 'unit_type.name', 'unit_type.description'],
            contains: { fields: ['unit_type.name'] },
        },
    };

    @Input() public id?: number;

    @Output() public resultsLength = new EventEmitter<number>();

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
        this.opportunityTypesUnitTypesService.update.assigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['id']?.currentValue) {
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.opportunity_types', this.id));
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

    public onDeleteRow(id: number): void {
        this.opportunityTypesUnitTypesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.opportunityTypesUnitTypesService.update.unassigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
