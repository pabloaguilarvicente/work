import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterModule } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-categories-list',
    templateUrl: './categories-list.component.html',
    imports: [
        LowerCasePipe,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        RouterModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class CategoriesListComponent {
    public resultsLength = 0;
    public salesExecutivesIds = new Set<number>();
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
            settings: {
                tooltip: (row) =>
                    !this.salesExecutivesIds.has(row.id) ? 'delete.label' : 'sales_executives.not_deletable',
                disable: (row) => this.salesExecutivesIds.has(row.id),
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: `clients/${this.profileService.profile.client?.id}/categories`,
        params: {
            fields: ['id', 'name', 'description', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private profileService: ProfileService,
        private categoriesService: CategoriesService,
        private invianMessages: InvianMessagesService
    ) {
        this.profileService.profile.client?.settings.campaigns_categories_responsables_id.map((id) => {
            this.salesExecutivesIds.add(id);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: ClientCategory): void {
        this.router.navigate(['settings/users/categories/details', data.id]);
    }

    public deleteAdvertiserType(id: number): void {
        this.categoriesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
