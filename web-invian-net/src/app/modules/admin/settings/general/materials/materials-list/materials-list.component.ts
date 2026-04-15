import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Material } from '@modules/admin/settings/general/materials/materials.model';
import { MaterialsService } from '@modules/admin/settings/general/materials/materials.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-materials',
    templateUrl: './materials-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
    ],
})
export class MaterialsListComponent {
    private readonly currencyCode: string = Currencies.getCurrency();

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
            header: { key: 'category_name', label: 'category.label' },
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
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    private sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'materials',
        params: {
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private materialService: MaterialsService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    private getSort(value: Sort): void {
        this.sort = value;
    }

    public onSelectRow(data: Material): void {
        this.router.navigate(['settings/general/materials/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.materialService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
