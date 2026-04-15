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
import { Serie } from '@modules/admin/settings/general/series/series.model';
import { SeriesService } from '@modules/admin/settings/general/series/series.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-series-list',
    templateUrl: './series-list.component.html',
    imports: [
        LowerCasePipe,
        InvianBreadCrumbComponent,
        TranslateModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        RouterModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class SeriesListComponent {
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
            header: { key: 'prefix', label: 'prefix.label' },
            cell: 'prefix',
            type: 'text',
            sortable: true,
            hide: { label: 'prefix.label', visible: true },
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
        route: 'series',
        params: {
            fields: ['id', 'name', 'description', 'prefix', 'options'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private seriesService: SeriesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Serie): void {
        this.router.navigate(['/settings/general/series/details', data.id]);
    }

    public deleteItem(id: number): void {
        this.seriesService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
