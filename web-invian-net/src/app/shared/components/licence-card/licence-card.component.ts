/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input, TemplateRef } from '@angular/core';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'invian-licence-card',
    templateUrl: './licence-card.component.html',
    imports: [TranslateModule, InvianTableComponent, InvianSearchOptionComponent],
})
export class LicenceCardComponent {
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    @Input() label = '';
    @Input() columns: Columns[] = [];
    @Input() customColumns?: TemplateRef<any>;
    @Input() serviceParams!: ServiceParams;
    @Input() update?: Subject<void>;

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }
}
