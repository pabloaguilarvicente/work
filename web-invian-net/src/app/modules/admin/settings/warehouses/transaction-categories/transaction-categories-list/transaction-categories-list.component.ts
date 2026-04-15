import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TransactionCategory } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.model';
import { TransactionCategoriesService } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-transaction-categories-list',
    templateUrl: './transaction-categories-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class TransactionCategoriesListComponent {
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
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'transactions/categories',
        params: {
            fields: ['id', 'name', 'description'],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private transactionCategoriesService: TransactionCategoriesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: TransactionCategory): void {
        this.router.navigate(['settings/warehouses/transaction-categories/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.transactionCategoriesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
