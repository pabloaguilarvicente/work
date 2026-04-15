import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import {
    facesColumns,
    facesServiceParams,
    unitsColumns,
    unitsServiceParams,
} from '@modules/admin/apps/task/settings/licences/assigned/assigned.model';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'task-licences-assigned',
    templateUrl: './assigned.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class AssignedComponent implements OnInit, OnDestroy, OnChanges {
    @Input() reload = new Subject<void>();
    @Input() loading = new Map<number, boolean>();
    @Input() type: 'faces' | 'units' = 'units';

    @Output() toggleDisponibility = new EventEmitter<TaskLicence>();
    @Output() toggleVisibility = new EventEmitter<TaskLicence>();
    @Output() unassign = new EventEmitter<TaskLicence>();

    public search: string | null = null;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public title = 'units.assigned';

    public columns: Columns[] = cloneDeep(unitsColumns);

    public serviceParams: ServiceParams = cloneDeep(unitsServiceParams);

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['type'] && changes['type'].currentValue) {
            if (changes['type'].currentValue === 'units') {
                this.title = 'units.assigned';
                this.columns = cloneDeep(unitsColumns);
                this.serviceParams = cloneDeep(unitsServiceParams);
            }

            if (changes['type'].currentValue === 'faces') {
                this.title = 'faces.assigned';
                this.columns = cloneDeep(facesColumns);
                this.serviceParams = cloneDeep(facesServiceParams);
            }
        }
    }

    ngOnInit(): void {
        this.reload.subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.reload.unsubscribe();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(search: string | null) {
        this.search = search;
    }

    public getSort(sort: Sort) {
        this.sort = sort;
    }
}
