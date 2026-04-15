import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Period } from '@modules/admin/settings/general/periods/period.model';
import { PeriodsService } from '@modules/admin/settings/general/periods/periods.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-periods-list',
    templateUrl: './periods-list.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianNumbersPipe,
    ],
})
export class PeriodsListComponent {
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
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'type.name', label: 'period_type.label' },
            cell: 'type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'period_type.label', visible: true },
        },
        {
            header: { key: 'segments', label: 'segments.label' },
            cell: 'segments',
            type: 'text',
            sortable: true,
            hide: { label: 'segments.label', visible: true },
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
        route: 'periods',
        params: {
            fields: ['id', 'name', 'start_date', 'finish_date', 'type.name', 'segments', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private periodService: PeriodsService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Period): void {
        this.router.navigate(['settings/general/periods/details', data.id]);
    }

    public deleteOperation(id: number): void {
        this.periodService.deletePeriod(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
