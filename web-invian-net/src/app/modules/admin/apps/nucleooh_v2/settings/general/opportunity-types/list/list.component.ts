/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianDrawFlowThumbnailComponent } from '@invian/components/draw-flows/draw-flow-thumbnail/draw-flow-thumbnail.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianContrastColorPipe } from '@invian/pipes/contrast-color/contrast-color.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { OpportunityTypesFlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.service';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { SimpleModel } from '@shared/models/simple.model';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'nucleooh-settings-opportunity-types',
    templateUrl: './list.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianDrawFlowThumbnailComponent,
        InvianContrastColorPipe,
        InvianNumbersPipe,
    ],
})
export class OpportunityTypesListComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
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
            header: { key: 'flows', label: 'flows.label' },
            cell: 'flows',
            type: 'template',
            sortable: true,
            hide: { label: 'flows.label', visible: true },
        },
        {
            header: { key: 'options.faces_lock_type', label: 'face_lock_types.label' },
            cell: 'options.faces_lock_type',
            type: 'template',
            sortable: true,
            hide: { label: 'face_lock_types.label', visible: true },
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

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/opportunity_types',
        params: {
            fields: ['id', 'name', 'color', 'description', 'created_at', 'options'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    public opportunityTypesFlows = new Map<number, OpportunityTypesFlow[]>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private opportunityTypesService: OpportunityTypesService,
        private opportunityTypesFlowsService: OpportunityTypesFlowsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onSelectRow(data: SimpleModel): void {
        this.router.navigate(['/apps/nucleooh_v2/settings/general/opportunity-types/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.opportunityTypesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public addItem(): void {
        this.router.navigate(['/apps/nucleooh_v2/settings/general/opportunity-types/details']);
    }

    public getPaginatedDataSource(data: any[]): void {
        if (data.length === 0) return;

        const ids = new Set<number>();

        data.forEach((item) => {
            if (!this.opportunityTypesFlows.has(item.id)) {
                ids.add(item.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: [],
            opportunity_types: Array.from(ids),
            sort: { position: SortDirection.ASC },
            paginate: false,
        };

        this.opportunityTypesFlowsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    if (!this.opportunityTypesFlows.has(item.opportunity_type.id)) {
                        this.opportunityTypesFlows.set(item.opportunity_type.id, []);
                    }

                    this.opportunityTypesFlows.get(item.opportunity_type.id)?.push(item);
                });
            },
        });
    }
}
