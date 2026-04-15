import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-conditions-list',
    templateUrl: './conditions-list.component.html',
    imports: [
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
export class ConditionsListComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: `translation.name.${this.translateService.currentLang}`,
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: `translation.description.${this.translateService.currentLang}`,
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'activity.name', label: 'type.label' },
            cell: `activity.translation.name.${this.translateService.currentLang}`,
            type: 'text',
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
    ];

    public serviceParams: ServiceParams = {
        route: 'operational/conditions',
        params: {
            fields: [],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(private translateService: TranslateService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }
}
