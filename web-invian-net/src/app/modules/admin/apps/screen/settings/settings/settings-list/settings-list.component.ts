import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { Configuration } from '@modules/admin/apps/screen/settings/licences/licence.model';
import { SettingsService } from '@modules/admin/apps/screen/settings/settings/settings.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-settings-list',
    templateUrl: './settings-list.component.html',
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
        InvianProgressBarComponent,
        InvianDurationPipe,
        InvianNumbersPipe,
    ],
})
export class SettingsListComponent {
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
            header: { key: 'time_between_alarms', label: 'time_between_alarms.label' },
            cell: 'time_between_alarms',
            type: 'template',
            sortable: true,
            hide: { label: 'time_between_alarms.label', visible: true },
        },
        {
            header: { key: 'alarm_percentage', label: 'alarm_percentage.label' },
            cell: 'alarm_percentage',
            type: 'template',
            sortable: true,
            hide: { label: 'alarm_percentage.label', visible: true },
        },
        {
            header: { key: 'alarm_time', label: 'alarm_time.label' },
            cell: 'alarm_time',
            type: 'template',
            sortable: true,
            hide: { label: 'alarm_time.label', visible: true },
        },
        {
            header: { key: 'alarm_sensitivity', label: 'alarm_sensitivity.label' },
            cell: 'alarm_sensitivity',
            type: 'template',
            sortable: true,
            hide: { label: 'alarm_sensitivity.label', visible: true },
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
        route: 'screen/configurations',
        params: {
            contains: { fields: ['name'] },
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private settingsService: SettingsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(data: Configuration): void {
        this.router.navigate(['apps/screen/settings/settings/details', data.id]);
    }

    public onDeleteRow(id: number): void {
        this.settingsService.deleteSetting(id).subscribe({
            next: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
