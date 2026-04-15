import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { CampaignsRequestComponent } from '@modules/admin/apps/pop/tracking/campaigns-request/campaigns-request.component';
import { CampaignsComponent } from '@modules/admin/apps/pop/tracking/campaigns/campaigns.component';
import { CitiesComponent } from '@modules/admin/apps/pop/tracking/cities/cities.component';
import { InstructionsComponent } from '@modules/admin/apps/pop/tracking/instructions/instructions.component';
import { RoutesComponent } from '@modules/admin/apps/pop/tracking/routes/routes.component';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { CampaignServiceStatusCount } from '@shared/services/campaigns/services/services.model';
import { CampaignsServicesService } from '@shared/services/campaigns/services/services.service';
import { ProfileService } from '@shared/services/profile.service';
import { subMonths } from 'date-fns';

interface Filters {
    advertisers?: number;
    created_by?: number[];
    responsables?: number;
}

@Component({
    selector: 'app-tracking',
    templateUrl: 'tracking.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatTabsModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianCallbackPipe,
        InvianFilterOptionMenusComponent,
        InvianNumbersPipe,
        // Components
        CampaignsRequestComponent,
        CampaignsComponent,
        RoutesComponent,
        CitiesComponent,
        InstructionsComponent,
    ],
})
export class TrackingComponent implements OnInit {
    public selectedTab = 0;

    public search: string | null = null;
    public statusCounterData: CampaignServiceStatusCount[] = [];
    public filtersSelected: Filters = {};

    public resultsData: Record<string, number> = {
        campaigns_request: 0,
        campaigns: 0,
        routes: 0,
        cities: 0,
    };

    public searchValueTab: Record<string, string | null> = {
        instructions: null,
        campaigns_request: null,
        campaigns: null,
        routes: null,
        cities: null,
    };

    public rangeDateSelected: DateRange<Date> | null = {
        start: subMonths(new Date(), 1),
        end: new Date(),
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'created_by',
            label: 'created_by.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: (row) => `${row.person.name} ${row.person.lastname}`,
                captions: 'person.email',
                avatar: 'person.avatar_url',
            },
            serviceParams: {
                route: 'persons/users',
                params: {
                    fields: ['id', 'person'],
                    contains: { fields: ['person.fullname', 'person.email'] },
                    sort: { 'person.name': SortDirection.ASC },
                },
            },
        },
        {
            type: 'fast',
            filter: 'responsables',
            label: 'sales_executive.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                avatar: 'avatar_url',
                labels: (row) => `${row.name} ${row.lastname}`,
                captions: 'email',
            },
            serviceParams: {
                route: 'persons',
                params: {
                    fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                    contains: { fields: ['fullname', 'email'] },
                    sort: { name: SortDirection.ASC },
                    categories: this.profileService.profile.client?.settings.campaigns_categories_responsables_id,
                },
            },
        },
        {
            type: 'fast',
            filter: 'advertisers',
            label: 'advertiser.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: Advertiser | null) => {
                    if (row?.is_agency) {
                        return this.translateService.instant('agency.media');
                    } else {
                        return row?.agency
                            ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                            : this.translateService.instant('advertiser.label');
                    }
                },
                settings: {
                    image: {
                        value: 'icon_url',
                        hidden: (row: Advertiser | null) => !row?.icon_url,
                    },
                    icon: {
                        value: (row: Advertiser | null) =>
                            row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                        hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                    },
                },
                tooltip: (row: Advertiser | null) =>
                    !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
                disable: (row: Advertiser | null) => !row?.enabled,
            },
            serviceParams: {
                route: 'advertisers',
                params: {
                    fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: true,
                    type: 'all',
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private campaignsServicesService: CampaignsServicesService,
        private translateService: TranslateService,
        private invianFiltersService: InvianFiltersService,
        private profileService: ProfileService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
        this.getStatusCount();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Recover filters from filter service
     */
    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        this.filtersSelected = savedFilters.WoSimpleFiltersSelected ?? this.filtersSelected;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSelection(value: Filters): void {
        this.filtersSelected = value;
        this.getStatusCount();
    }

    public getStatusCount() {
        const params = {
            services: ServiceId.POP_V2,
            ranges: {
                start: Dates.format(this.rangeDateSelected?.start ?? null, DateFormat.DATE_01),
                end: Dates.format(this.rangeDateSelected?.end ?? null, DateFormat.DATE_01),
            },
        };
        this.campaignsServicesService.getStatusCount(params).subscribe({
            next: (response) => {
                this.statusCounterData = response.data;
            },
        });
    }

    public onSearch(value: string | null) {
        this.search = value;

        switch (this.selectedTab) {
            case 0:
                this.searchValueTab['instructions'] = value;
                break;
            case 1:
                this.searchValueTab['campaigns_request'] = value;
                break;
            case 2:
                this.searchValueTab['campaigns'] = value;
                break;
            case 3:
                this.searchValueTab['routes'] = value;
                break;
            case 4:
                this.searchValueTab['cities'] = value;
                break;
        }
    }

    public onTabChange(event: MatTabChangeEvent) {
        this.selectedTab = event.index;

        switch (event.index) {
            case 0:
                this.search = this.searchValueTab['instructions'];
                break;
            case 1:
                this.search = this.searchValueTab['campaigns_request'];
                break;
            case 2:
                this.search = this.searchValueTab['campaigns'];
                break;
            case 3:
                this.search = this.searchValueTab['routes'];
                break;
            case 4:
                this.search = this.searchValueTab['cities'];
                break;
        }
    }

    public getBackgroundColorStatus(status: string) {
        switch (status) {
            case 'pending':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'cancelled':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-500';
            case 'finalized':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'in_process':
                return 'bg-warning-50 text-warning-800 dark:bg-white dark:bg-opacity-5 dark:text-warning-500';
            default:
                return '';
        }
    }
}
