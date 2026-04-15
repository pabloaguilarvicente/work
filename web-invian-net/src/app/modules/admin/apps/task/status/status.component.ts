/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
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
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { CampaignsRequestComponent } from '@modules/admin/apps/task/status/campaigns-request/campaigns-request.component';
import { CampaignsComponent } from '@modules/admin/apps/task/status/campaigns/campaigns.component';
import { CitiesComponent } from '@modules/admin/apps/task/status/cities/cities.component';
import { RoutesComponent } from '@modules/admin/apps/task/status/routes/routes.component';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceId } from '@shared/models/services.model';
import { CampaignServiceStatusCount } from '@shared/services/campaigns/services/services.model';
import { CampaignsServicesService } from '@shared/services/campaigns/services/services.service';
import { subMonths } from 'date-fns';

@Component({
    selector: 'app-status',
    templateUrl: './status.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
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
        MatTabsModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianNumbersPipe,
        CampaignsRequestComponent,
        CampaignsComponent,
        RoutesComponent,
        CitiesComponent,
    ],
})
export class StatusComponent implements OnInit {
    private selectedTab = 0;

    public search?: string | null;

    public resultsData: Record<string, number> = {
        campaigns_request: 0,
        campaigns: 0,
        routes: 0,
        cities: 0,
    };

    public searchValueTab: Record<string, string | null> = {
        campaigns_request: null as string | null,
        campaigns: null as string | null,
        routes: null as string | null,
        cities: null as string | null,
    };

    public rangeDateSelected: DateRange<Date> | null = {
        start: subMonths(new Date(), 1),
        end: new Date(),
    };

    public statusCounterData: CampaignServiceStatusCount[] = [];

    /**
     * Constructor
     */
    constructor(private campaignsServicesService: CampaignsServicesService) {}

    ngOnInit(): void {
        this.getStatusCount();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getStatusCount() {
        const params = {
            services: ServiceId.TASK,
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
                this.searchValueTab['campaigns_request'] = value;
                break;
            case 1:
                this.searchValueTab['campaigns'] = value;
                break;
            case 2:
                this.searchValueTab['routes'] = value;
                break;
            case 3:
                this.searchValueTab['cities'] = value;
                break;
        }
    }

    public onTabChange(event: any) {
        this.selectedTab = event.index;
        switch (event.index) {
            case 0:
                this.search = this.searchValueTab['campaigns_request'];
                break;
            case 1:
                this.search = this.searchValueTab['campaigns'];
                break;
            case 2:
                this.search = this.searchValueTab['routes'];
                break;
            case 3:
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
