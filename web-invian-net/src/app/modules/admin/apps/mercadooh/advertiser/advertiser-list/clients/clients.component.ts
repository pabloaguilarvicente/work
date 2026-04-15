import { Component } from '@angular/core';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'mercadooh-clients',
    templateUrl: './clients.component.html',
    imports: [InvianSearchOptionComponent, InvianExportComponent, InvianTableComponent],
})
export class ClientsComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'advertiser.address', label: 'address.label' },
            cell: 'advertiser.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
        },
        {
            header: { key: 'phone', label: 'phone.label' },
            cell: 'advertiser.phone',
            type: 'text',
            sortable: true,
            hide: { label: 'phone.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'mercadooh/advertisers',
        params: {
            fields: [
                'id',
                'email',
                'advertiser.name',
                'advertiser.business_name',
                'advertiser.address',
                'advertiser.email',
                'advertiser.tin',
                'advertiser.phone',
                'created_at',
            ],
            contains: {
                fields: ['advertiser.name', 'advertiser.business_name'],
            },
            with_campaigns: false,
        },
    };

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }
}
