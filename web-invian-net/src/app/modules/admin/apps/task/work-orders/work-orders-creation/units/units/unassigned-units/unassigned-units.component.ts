import { Component, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';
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
import { LicencesService } from '@modules/admin/apps/task/settings/licences/licences.service';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-unassigned-units',
    templateUrl: './unassigned-units.component.html',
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
export class WOCreationUnassignedUnitsComponent implements OnInit, OnChanges, OnDestroy {
    @Input() selectedUnitType?: number;
    @Input() selectedCity?: number;

    private dataSource: TaskLicence[] = [];
    private units: TaskLicence[] = [];
    private search!: string;
    private onDestroy = new Subject<void>();

    public loading = true;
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
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private workOrdersNewService: WorkOrdersCreationService,
        private licencesService: LicencesService
    ) {
        this.getUnitsObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getUnits();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    ngOnChanges(): void {
        this.listFilter();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(): QueryParams {
        const defaultParams = {
            fields: ['id', 'unit', 'city', 'visible', 'enabled'],
            sort: { id: SortDirection.DESC },
            paginate: false,
        };

        const params = {
            type_licences: 'unit',
        };

        return setParams(defaultParams, params);
    }

    private getUnits(): void {
        this.licencesService.getLicences(this.getParams()).subscribe({
            next: (response) => {
                this.units = this.formatResponse(response.data);
                this.workOrdersNewService.setUnitsObservable(this.units);
                this.workOrdersNewService.setRoutesObservable([]);
                this.workOrdersNewService.setCampaignsObservable([]);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private formatResponse(data: TaskLicence[]): TaskLicence[] {
        data.forEach((item) => {
            item.selected = false;
        });
        return data;
    }

    private getUnitsObs(): void {
        this.workOrdersNewService
            .getUnitsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe(() => {
                this.listFilter();
            });
    }

    private listFilter(): void {
        let units = [...this.units];

        if (this.selectedUnitType) {
            units = units.filter((item) => item.unit?.type.id === this.selectedUnitType);
        }

        if (this.selectedCity) {
            units = units.filter((item) => item.city?.id === this.selectedCity);
        }

        units = units.filter((item) => item.selected === false);
        this.dataSource = units;
        this.getSearch(this.search);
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

    public assign(data: TaskLicence): void {
        this.units.forEach((item) => {
            if (item.id === data.id) item.selected = true;
        });
        this.workOrdersNewService.setUnitsObservable(this.units);
    }
}
