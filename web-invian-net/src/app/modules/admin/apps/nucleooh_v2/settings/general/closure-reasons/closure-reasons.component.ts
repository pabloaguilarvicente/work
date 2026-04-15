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
import { ClosureReasonsService } from '@modules/admin/apps/nucleooh_v2/settings/general/closure-reasons/closure-reasons.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { SimpleModel } from '@shared/models/simple.model';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'opportunities-settings-closure-reasons',
    templateUrl: './closure-reasons.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianTableComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
    ],
})
export class ClosureReasonsComponent {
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
        route: 'nucleooh/v2/closure_categories',
        params: {
            fields: ['id', 'name', 'description', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    constructor(
        private router: Router,
        private closureReasonsService: ClosureReasonsService,
        private invianMessages: InvianMessagesService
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
        this.router.navigate(['/apps/nucleooh_v2/settings/general/closure-reasons/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.closureReasonsService.deleteRequestClosureReasons(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public addItem(): void {
        this.router.navigate(['/apps/nucleooh_v2/settings/general/closure-reasons/details']);
    }
}
