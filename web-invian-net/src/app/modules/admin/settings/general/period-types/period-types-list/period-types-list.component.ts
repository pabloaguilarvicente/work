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
import { PeriodType } from '@modules/admin/settings/general/period-types/period-types.model';
import { PeriodTypesService } from '@modules/admin/settings/general/period-types/period-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-period-types-list',
    templateUrl: './period-types-list.component.html',
    imports: [
        RouterModule,
        LowerCasePipe,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class PeriodTypesListComponent {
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
            header: { key: 'quantity', label: 'quantity.label' },
            cell: 'quantity',
            type: 'template',
            sortable: true,
            hide: { label: 'quantity.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'periods/types',
        params: {
            fields: ['id', 'name', 'description', 'quantity', 'date_type', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    constructor(
        private router: Router,
        private periodTypesService: PeriodTypesService,
        private invianMessages: InvianMessagesService
    ) {}

    public getSearch(value: string): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: PeriodType): void {
        this.router.navigate(['settings/general/period-types/details', data.id]);
    }

    public deleteRow(data: number): void {
        this.periodTypesService.delete(data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
