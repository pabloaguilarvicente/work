import { LowerCasePipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { IncidencesDashboardComponent } from '@modules/admin/dashboard/incidences/incidences-dashboard/incidences-dashboard.component';
import { IncidencesListComponent } from '@modules/admin/dashboard/incidences/incidences-list/incidences-list.component';
import { IncidencesPendingComponent } from '@modules/admin/dashboard/incidences/incidences-pending/incidences-pending.component';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule } from '@ngx-translate/core';
import { subYears } from 'date-fns';
import { assign, omit } from 'lodash-es';

interface Filters {
    filter_by?: string;
    ranges?: DateRange<string>;
}

@Component({
    selector: 'app-incidences',
    templateUrl: './incidences.component.html',
    imports: [
        RouterLink,
        LowerCasePipe,
        TranslateModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatTabsModule,
        InvianSearchOptionComponent,
        InvianExportComponent,
        IncidencesPendingComponent,
        IncidencesListComponent,
        IncidencesDashboardComponent,
        InvianBreadCrumbComponent,
    ],
})
export class IncidencesComponent implements OnInit, OnDestroy {
    public selectedTab = 0;
    public inputSearch: string | null = null;

    public loaded = {
        details: false,
        dashboard: false,
    };

    public resultsData = {
        details: 0,
        pending: 0,
    };

    public searchValueTab = {
        pending: null as string | null,
        details: null as string | null,
    };

    public filters: Filters = {
        filter_by: 'days',
        ranges: {
            start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
            end: Dates.format(new Date(), DateFormat.DATE_01),
        },
    };

    /**
     * Constructor
     */
    constructor(private incidencesService: IncidencesService) {}

    ngOnInit(): void {
        this.incidencesService.params$.subscribe((params) => {
            if (params?.['tab'] === 'list') {
                assign(this.filters, omit(params, 'tab'));
            }
        });
    }

    ngOnDestroy(): void {
        // Reset the params
        this.incidencesService.params = {
            tab: null,
            ranges: {
                start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
                end: Dates.format(new Date(), DateFormat.DATE_01),
            },
            indicator: true,
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.inputSearch = value;
        switch (this.selectedTab) {
            case 0:
                this.searchValueTab.pending = value;
                break;
            case 1:
                this.searchValueTab.details = value;
                break;
        }
    }

    public onTabChange(event: MatTabChangeEvent): void {
        this.selectedTab = event.index;
        switch (event.index) {
            case 0:
                this.inputSearch = this.searchValueTab.pending;
                break;
            case 1:
                this.inputSearch = this.searchValueTab.details;
                this.loaded.details = true;
                break;
            case 2:
                this.inputSearch = null;
                this.loaded.dashboard = true;
                break;
        }
    }
}
