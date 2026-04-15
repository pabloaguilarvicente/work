import { Component, OnDestroy } from '@angular/core';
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
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-assigned-units',
    templateUrl: './assigned-units.component.html',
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
export class WOCreationAssignedUnitsComponent implements OnDestroy {
    private dataSource: TaskLicence[] = [];
    private units: TaskLicence[] = [];
    private search!: string;
    private onDestroy = new Subject<void>();

    public filteredDataSource: TaskLicence[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'name.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'unit.type_element', label: 'element_type.label' },
            cell: 'unit.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.getUnitsObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUnitsObs(): void {
        this.workOrdersNewService
            .getUnitsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.units = data;
                this.dataSource = data.filter((element) => element.selected === true);
                this.getSearch(this.search);
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value ?? '';
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.unit.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public unassign(id: number): void {
        this.units.forEach((item) => {
            if (item.id === id) item.selected = false;
        });
        this.workOrdersNewService.setUnitsObservable(this.units);
    }

    public goForward(): void {
        this.workOrdersNewService.setCompleteStepObservable('units');
    }
}
