import { Component } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent, REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { ActivitiesComponent } from '@modules/admin/apps/task/dashboard/activities/activities.component';
import { BreaksComponent } from '@modules/admin/apps/task/dashboard/breaks/breaks.component';
import { DashboardFilters, TaskDashboardTabs } from '@modules/admin/apps/task/dashboard/dashboard.model';
import { TaskDashboardService } from '@modules/admin/apps/task/dashboard/dashboard.service';
import { LicencesComponent } from '@modules/admin/apps/task/dashboard/licences/licences.component';
import { MaterialsComponent } from '@modules/admin/apps/task/dashboard/materials/materials.component';
import { OverviewComponent } from '@modules/admin/apps/task/dashboard/overview/overview.component';
import { TaskComponent } from '@modules/admin/apps/task/dashboard/task/task.component';
import { UserGroupComponent } from '@modules/admin/apps/task/dashboard/user-group/user-group.component';
import { UsersComponent } from '@modules/admin/apps/task/dashboard/users/users.component';
import { WorkOrdersComponent } from '@modules/admin/apps/task/dashboard/work-orders/work-orders.component';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    imports: [
        TranslateModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatTabsModule,
        OverviewComponent,
        WorkOrdersComponent,
        TaskComponent,
        ActivitiesComponent,
        LicencesComponent,
        UsersComponent,
        UserGroupComponent,
        BreaksComponent,
        MaterialsComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianExportComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
    ],
})
export class DashboardComponent {
    public typeLicencesControl = new FormControl('unit');

    public filters!: DashboardFilters;

    public typeLicencesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'unit',
                name: 'unit.label',
            },
            {
                key: 'face',
                name: 'face.label',
            },
        ],
    };

    public tabLazyLoading: Record<string, boolean> = {
        work_orders: false,
        tasks: false,
        activities: false,
        faces_units: false,
        users: false,
        users_groups: false,
        breaks: false,
        materials: false,
    };

    public typeUnitFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
    };

    public exportMetadata = {
        filters: {
            type_licences: 'unit' as string | null,
            ranges: null as DateRange<string> | null,
        },
    };

    public reference: keyof typeof REPORT_REFERENCES | null = null;

    public searchByTabs: Record<string, string | null> = {
        work_orders: null,
        tasks: null,
        activities: null,
        faces_units: null,
        users: null,
        users_groups: null,
        breaks: null,
        materials: null,
    };

    private readonly tabAndReference: [TaskDashboardTabs, keyof typeof REPORT_REFERENCES | null][] = [
        ['overview', null],
        ['work_orders', 'DASHBOARD_WORK_ORDERS'],
        ['tasks', 'DASHBOARD_TASKS'],
        ['activities', 'DASHBOARD_ACTIVITIES'],
        ['faces_units', 'DASHBOARD_WORK_ORDERS_LICENCES'],
        ['users', 'DASHBOARD_USERS'],
        ['users_groups', 'DASHBOARD_GROUPS'],
        ['breaks', 'DASHBOARD_BREAKS'],
        ['materials', 'DASHBOARD_MATERIALS'],
    ];

    /**
     * Constructor
     */
    constructor(private taskDashboardService: TaskDashboardService) {
        this.getFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getFilters(): void {
        this.filters = this.taskDashboardService.filters;
        this.setExportMetadata();
    }

    private setExportMetadata(): void {
        this.exportMetadata = {
            filters: {
                type_licences: this.filters.params.type_licences,
                ranges: this.filters.params.ranges,
            },
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSelectionUnitType(event: Record<string, number>) {
        this.filters.params.unit_types = event ? event['id'] : null;
        this.setExportMetadata();
        this.taskDashboardService.filters = this.filters;
    }

    public getSelectionTypeLicences(event: Record<string, number>) {
        this.filters.params.type_licences = event ? event['key']?.toString() : null;
        this.setExportMetadata();
        this.taskDashboardService.filters = this.filters;
    }

    public onRangeDatesChange(value: DateRange<Date> | null) {
        if (!value) {
            this.filters = cloneDeep(set(this.filters, 'params.ranges', undefined));
        } else {
            this.filters = cloneDeep(
                set(this.filters, 'params.ranges', {
                    start: `${Dates.format(value.start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                    end: `${Dates.format(value.end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                })
            );
        }

        this.setExportMetadata();
        this.taskDashboardService.filters = this.filters;
    }

    public onSelectedTabChange(event: MatTabChangeEvent) {
        const currentTab = this.tabAndReference[event.index][0];
        this.reference = this.tabAndReference[event.index][1];

        this.filters.selectedTab = currentTab;

        set(this.filters, 'params.contains.text', this.searchByTabs[currentTab]);
        this.taskDashboardService.filters = this.filters;
        if (!this.tabLazyLoading[currentTab]) this.tabLazyLoading[currentTab] = true;
    }

    public getSearch(event: string | null) {
        this.searchByTabs[this.filters.selectedTab] = event;

        set(this.filters, 'params.contains.text', event);

        this.taskDashboardService.filters = this.filters;
    }
}
