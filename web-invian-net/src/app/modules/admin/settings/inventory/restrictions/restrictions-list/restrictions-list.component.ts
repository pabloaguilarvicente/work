import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { Restriction } from '@modules/admin/settings/inventory/restrictions/restrictions.model';
import { RestrictionsService } from '@modules/admin/settings/inventory/restrictions/restrictions.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-restrictions-list',
    templateUrl: './restrictions-list.component.html',
    imports: [
        LowerCasePipe,
        NgClass,
        InvianBreadCrumbComponent,
        TranslateModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class RestrictionsListComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'allowed', label: 'type.label' },
            cell: 'allowed',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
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

    public serviceParams: ServiceParams = {
        route: 'restrictions',
        params: {
            fields: ['id', 'name', 'description', 'allowed', 'created_at'],
            contains: { fields: ['name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private restrictionsService: RestrictionsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Restriction): void {
        this.router.navigate(['settings/inventory/restrictions/details', data.id]);
    }

    public addRestriction(): void {
        this.router.navigate(['settings/inventory/restrictions/details']);
    }

    public deleteRestriction(id: number): void {
        this.restrictionsService.delete(id).subscribe({
            next: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
