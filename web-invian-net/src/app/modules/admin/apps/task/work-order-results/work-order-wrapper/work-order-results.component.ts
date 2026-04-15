/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { Dates } from '@invian/pipes/dates/dates.models';
import { GroupsResultsComponent } from '@modules/admin/apps/task/work-order-results/groups-results/groups-results.component';
import { ResultsComponent } from '@modules/admin/apps/task/work-order-results/results/results.component';
import { UserResultsComponent } from '@modules/admin/apps/task/work-order-results/user-results/user-results.component';
import { WorkOrderMapComponent } from '@modules/admin/apps/task/work-order-results/work-order-map/work-order-map.component';
import { WorkOrderResultsService } from '@modules/admin/apps/task/work-order-results/work-order-results.service';
import { ExportDialogComponent } from '@modules/admin/apps/task/work-order-results/work-order-wrapper/export-dialog/export-dialog.component';
import { TranslateModule } from '@ngx-translate/core';
import { get } from 'lodash-es';
import { NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

interface ExportMetadata {
    work_orders_length: number;
    activities_length: number;
    filters: {
        type_licences: string;
        ranges: {
            start: string | null;
            end: string | null;
        };
        tasks_id: number | null;
        tasks: number[] | null;
        work_orders?: number[];
        cities?: number[] | null;
        unit_types?: number[] | null;
        routes?: number | null;
    };
}

@Component({
    selector: 'app-work-order-results',
    templateUrl: './work-order-results.component.html',
    styleUrls: ['./work-order-results.component.scss'],
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatTabsModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        NgApexchartsModule,
        ResultsComponent,
        WorkOrderMapComponent,
        UserResultsComponent,
        GroupsResultsComponent,
        InvianBreadCrumbComponent,
    ],
})
export class WorkOrderResultsComponent implements OnInit, OnDestroy {
    @ViewChild('container') container?: ElementRef;

    private onDestroy = new Subject<void>();

    private tabs: any = [
        {
            tab: 'results',
            index: 0,
        },
        {
            tab: 'work-order-map',
            index: 1,
        },
        {
            tab: 'user-results',
            index: 2,
        },
        {
            tab: 'groups-results',
            index: 3,
        },
    ];

    public selectedIndex?: number = 0;
    public loadingReport = false;

    public exportMetadata: ExportMetadata = {
        work_orders_length: 0,
        activities_length: 0,
        filters: {
            type_licences: 'unit',
            ranges: {
                start: null,
                end: null,
            },
            tasks_id: null,
            tasks: [],
            work_orders: [],
            cities: [],
            unit_types: [],
            routes: null,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private workOrderResultsService: WorkOrderResultsService,
        private matDialog: MatDialog
    ) {
        this.activatedRoute.fragment.subscribe((fragment) => {
            this.tabs.forEach((element: any) => {
                if (element.tab === fragment) {
                    this.selectedIndex = element.index;
                }
            });
        });
    }

    ngOnInit(): void {
        this.getFilters();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFilters(): any {
        this.workOrderResultsService.resultsFilters.pipe(takeUntil(this.onDestroy)).subscribe((filters) => {
            if (filters?.ranges) {
                this.exportMetadata.filters.ranges = {
                    start: Dates.startOrEnd('start', filters.ranges.start),
                    end: Dates.startOrEnd('end', filters.ranges.end),
                };
            }

            this.exportMetadata.filters.tasks_id = filters?.tasks && filters.tasks.length > 0 ? filters.tasks[0] : null;

            this.exportMetadata.filters.tasks = get(filters, 'tasks', []);

            this.exportMetadata.filters.work_orders = get(filters, 'selected_work_orders', []);

            this.exportMetadata.work_orders_length = get(filters, 'work_orders_length', 0);

            this.exportMetadata.activities_length = get(filters, 'activities_length', 0);

            this.exportMetadata.filters.cities = get(filters, 'cities', []);

            this.exportMetadata.filters.unit_types = get(filters, 'unit_types', []);

            this.exportMetadata.filters.routes = get(filters, 'routes', null);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public selectedTabChange(event?: any) {
        this.tabs.forEach((element: any) => {
            if (element.index === event.index) {
                this.router.navigate([], { fragment: element.tab });
            }
        });
    }

    public exportDialog(): void {
        this.loadingReport = true;

        this.matDialog
            .open(ExportDialogComponent, {
                data: this.exportMetadata,
                panelClass: 'p-0-dialog',
                autoFocus: false,
                maxHeight: '90vh',
            })
            .afterClosed()
            .subscribe(() => {
                this.loadingReport = false;
            });
    }
}
