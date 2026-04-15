import { Component, Input, OnDestroy, OnInit } from '@angular/core';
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
import { WorkOrdersRoutesService } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/routes/routes.service';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { RoutesTask } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-unassigned-routes',
    templateUrl: './unassigned-routes.component.html',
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
export class WOCreationUnassignedRoutesComponent implements OnInit, OnDestroy {
    @Input() workOrderId?: number;
    @Input() isEditable = false;

    private dataSource: RoutesTask[] = [];
    private routes: RoutesTask[] = [];
    private onDestroy = new Subject<void>();
    private search!: string;

    public filteredDataSource: RoutesTask[] = [];
    public resultsLength = 0;
    public loading = true;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'total', label: 'units.total' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'units.total', visible: true },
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
        private workOrdersRoutesService: WorkOrdersRoutesService,
        private workOrdersCreationService: WorkOrdersCreationService
    ) {
        this.getRoutesObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getRoutes();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(): QueryParams {
        const defaultParams = {
            fields: ['id', 'name', 'total'],
            sort: { ['id']: SortDirection.DESC },
            paginate: false,
        };

        return setParams(defaultParams);
    }

    private getRoutes(): void {
        this.workOrdersRoutesService.getTaskRoutes(this.getParams()).subscribe({
            next: (response) => {
                this.routes = this.formatResponse(response.data);
                this.workOrdersCreationService.setRoutesObservable(this.routes);
                this.workOrdersCreationService.setUnitsObservable([]);
                this.workOrdersCreationService.setCampaignsObservable([]);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private formatResponse(data: RoutesTask[]): RoutesTask[] {
        data.forEach((item) => {
            item.selected = false;
        });
        return data;
    }

    private getRoutesObs(): void {
        this.workOrdersCreationService
            .getRoutesObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe(() => {
                let routes: RoutesTask[] = [...this.routes];
                routes = routes.filter((item) => item.selected === false);
                this.dataSource = routes;
                this.getSearch(this.search);
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public Hooks methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value ?? '';
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public assign(data: RoutesTask): void {
        this.routes.forEach((item) => {
            if (item.id === data.id) item.selected = true;
        });
        this.workOrdersCreationService.setRoutesObservable(this.routes);
    }
}
