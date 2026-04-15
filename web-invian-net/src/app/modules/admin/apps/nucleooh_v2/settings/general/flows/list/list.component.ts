import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Flows } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { FlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'nucleooh-settings-flows',
    templateUrl: './list.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class FlowsListComponent {
    public resultsLength = 0;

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
            header: { key: 'user_category.name', label: 'approve.category' },
            cell: 'user_category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'users.category', visible: true },
        },
        {
            header: { key: 'opportunity_types', label: 'opportunity_types.label' },
            cell: 'opportunity_types',
            type: 'text',
            sortable: true,
            hide: { label: 'opportunity_types.label', visible: true },
        },
        {
            header: { key: 'options.approve_by_creator', label: 'approve_by_creator.label' },
            cell: 'options.approve_by_creator',
            type: 'template',
            sortable: false,
            hide: { label: 'approve_by_creator.label', visible: true },
        },
        {
            header: { key: 'options.notify_creator', label: 'notify_creator.label' },
            cell: 'options.notify_creators',
            type: 'template',
            sortable: false,
            hide: { label: 'notify_creator.label', visible: true },
        },

        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (row.opportunity_types) {
                        return 'requires_unassing_opportunity';
                    }
                    return 'delete.label';
                },
                disable: (row) => {
                    return row.opportunity_types > 0;
                },
            },
        },
    ];

    public sort: Sort = { active: 'name', direction: SortDirection.ASC };

    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/flows',
        params: {
            fields: [],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private flowsService: FlowsService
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

    public onSelectRow(data: Flows): void {
        this.router.navigate(['/apps/nucleooh_v2/settings/general/flows/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.flowsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public addItem(): void {
        this.router.navigate(['/apps/nucleooh_v2/settings/general/flows/details']);
    }
}
