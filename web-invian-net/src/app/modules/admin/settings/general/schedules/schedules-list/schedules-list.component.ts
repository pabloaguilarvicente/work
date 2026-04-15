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
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { SimpleModel } from '@shared/models/simple.model';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-schedules-list',
    templateUrl: './schedules-list.component.html',
    imports: [
        InvianBreadCrumbComponent,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        LowerCasePipe,
        MatTooltipModule,
        InvianSearchOptionComponent,
        RouterLink,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class SchedulesListComponent {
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
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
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
        route: 'schedules',
        params: {
            fields: ['id', 'name', 'description', 'type', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private schedulesService: SchedulesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: SimpleModel): void {
        this.router.navigate(['settings/general/schedules/details', data.id]);
    }

    public deleteOperation(id: number): void {
        this.schedulesService.deleteSchedule(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
