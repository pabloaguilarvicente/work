import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Campaign } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { isNull, merge, set } from 'lodash-es';

interface Filters {
    campaign_date?: string;
    ranges?: DateRange<string>;
    clients?: number;
    campaign_date_status?: string;
}

@Component({
    selector: 'app-campaigns-list',
    templateUrl: './campaigns-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        RouterLink,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatMenuModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianFilterDateComponent,
        InvianOrderOptionComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianExportComponent,
        InvianFilterOptionMenusComponent,
        InvianHideOptionComponent,
        InvianProgressDateComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class CampaignsListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: false }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public mediaOwners = this.clientsService.getNucleoohClients().campaigns;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public noRequests = false;
    public dataSource: Campaign[] = [];
    public loading = true;
    public counterData: [string, number][] = [];

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: true,
            hide: { label: 'media_owner.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'responsable', label: 'sales_executive.label' },
            cell: 'responsable.avatar_url',
            type: 'avatar',
            sortable: true,
            hide: { label: 'sales_executive.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.responsable ? row.responsable.name + ' ' + row.responsable.lastname : 'Invian';
                },
                avatar: (row) => {
                    if (row.responsable) {
                        return {
                            id: row.responsable.id,
                            name: row.responsable.name,
                            lastname: row.responsable.lastname,
                            avatar_url:
                                row.responsable.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.responsable.avatar_url,
                        };
                    } else {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }
                },
            },
        },
        {
            header: { key: 'operation.name', label: 'operation.label' },
            cell: 'operation.name',
            type: 'text',
            sortable: true,
            hide: { label: 'operation.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'text',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'clients',
            label: 'media_owner.label',
            cleanable: true,
            multiple: false,
            searchable: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            dataSource: this.mediaOwners,
        },
        {
            type: 'fast',
            filter: 'campaign_date_status',
            label: 'status.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'finalized',
                    name: 'finalized.label',
                },
                {
                    key: 'scheduled',
                    name: 'pending.label',
                },
                {
                    key: 'active',
                    name: 'in_process.label',
                },
            ],
        },
    ];

    public selectedFilters: Filters = {
        campaign_date: Dates.format(new Date(), DateFormat.DATE_01),
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private clientsService: ClientsService,
        public pageSizeService: PageSizeService,
        private invianFiltersService: InvianFiltersService,
        private nucleoohCampaignService: NucleoohCampaignService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getCampaigns(false, true);
        this.getCounterData();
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

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        if (savedFilters.selectedFilters) {
            set(savedFilters.selectedFilters, 'campaign_date', Dates.format(new Date(), DateFormat.DATE_01));
            this.selectedFilters = savedFilters.selectedFilters;
        }

        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getCounterData(): void {
        this.nucleoohCampaignService.getCampaignStatus(this.selectedFilters).subscribe({
            next: (response) => {
                const statesToFilter: string[] = [];

                if (this.selectedFilters.campaign_date_status) {
                    statesToFilter.push(this.selectedFilters.campaign_date_status);
                } else {
                    statesToFilter.push('active', 'scheduled', 'finalized');
                }

                this.counterData = Object.entries(response.data).filter((item) => statesToFilter.includes(item[0]));
            },
        });
    }

    private getCampaigns(reloadPagination?: boolean, firstRequest = false): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.nucleoohCampaignService.getCampaigns(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;

                if (firstRequest && Object.values(this.selectedFilters).every((value) => isNull(value))) {
                    this.noRequests = response.meta.total === 0;
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const value = setParams(queryParams, this.selectedFilters);

        this.invianFiltersService.set('selectedFilters', this.selectedFilters);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return value;
    }

    private campaign2String(obj: Campaign): string {
        let texto = '';

        texto += `${this.translateService.instant('campaign.label')}: ${obj.name}\n`;
        texto += `${this.translateService.instant('advertiser.label')}: ${obj.advertiser.name}\n`;
        texto += `${this.translateService.instant('range_dates.label')}: ${Dates.format(
            obj.start_date,
            'DATE_03'
        )} - ${Dates.format(obj.finish_date, 'DATE_03')}\n`;
        texto += `${this.translateService.instant('operation.label')}: ${obj.operation.name}\n`;

        if (obj.origin) {
            texto += `${this.translateService.instant('origin.label')}: ${obj.origin}\n`;
        }

        if (obj.amount) {
            texto += `${this.translateService.instant('negotiated_price.label')}: ${Currencies.format(obj.amount, true)}\n`;
        }

        if (obj.responsable) {
            texto += `${this.translateService.instant('sales_executive.label')}: ${obj.responsable.name} ${
                obj.responsable.lastname
            }\n`;
        }

        return texto;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search value
     * @param value : string | null - search value
     */
    public getSearch(value: string | null): void {
        this.search = value;
        this.getCampaigns(true);
    }

    public getBackgroundColorStatus(status: string) {
        switch (status) {
            case 'scheduled':
                return 'bg-slate-700  text-gray-100 dark:bg-white dark:bg-opacity-5 dark:text-slate-500';
            case 'finalized':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'active':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            default:
                return '';
        }
    }

    /**
     * Handle range dates change
     * @param value : DateRange<Date> - range dates value
     */
    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.selectedFilters, 'ranges', null);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            };

            set(this.selectedFilters, 'ranges', ranges);
        }

        this.getCampaigns(true);
        this.getCounterData();
    }

    /**
     * @param value
     */
    public getSelection(value: Filters): void {
        merge(this.selectedFilters, value);
        this.getCampaigns(true);
        this.getCounterData();
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getCampaigns(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    /**
     *
     * @param data
     */
    public onSelectRow(data: Campaign): void {
        this.router.navigate(['/nucleooh/campaigns/details', data.id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getCampaigns();
    }

    public getStatus(startDate: string, finishDate: string): string {
        const currentDate = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const finish = new Date(finishDate + DateFormat.END_HOUR);

        if (currentDate > finish) {
            return 'finalized';
        }

        if (currentDate > start && currentDate < finish) {
            return 'published';
        }

        return 'pending';
    }

    public onCopy(data: Campaign): void {
        const texto = this.campaign2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }
}
