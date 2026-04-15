import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TransactionsCampaignsService } from '@modules/admin/settings/warehouses/transactions/services/campaigns/campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Person } from '@shared/models/person.model';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { assign, cloneDeep, set } from 'lodash-es';

interface Filters {
    ranges?: DateRange<string>;
    responsables?: number;
    advertisers?: number;
    created_by?: number;
}

@Component({
    selector: 'app-materials-reception-list',
    templateUrl: './materials-reception-list.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianProgressBarComponent,
        InvianCallbackPipe,
        InvianNumbersPipe,
    ],
})
export class MaterialsReceptionListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'responsable.id', label: 'sales_executive.label' },
            cell: 'responsable.id',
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
                            id: row.responsable.users_id,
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
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        // {
        //     header: { key: 'total.faces_digital', label: 'faces.digital' },
        //     cell: 'total.faces_digital',
        //     type: 'text',
        //     sortable: true,
        //     hide: { label: 'faces.digital', visible: true },
        // },
        {
            header: { key: 'total.faces_static', label: 'faces.static' },
            cell: 'total.faces_static',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.static', visible: true },
        },
        {
            header: { key: 'total.arts', label: 'arts.label' },
            cell: 'total.arts',
            type: 'template',
            sortable: false,
            hide: { label: 'arts.label', visible: true },
        },
        {
            header: { key: 'in_out', label: 'in_out.label' },
            cell: 'in_out',
            type: 'template',
            sortable: false,
            hide: { label: 'in_out.label', visible: true },
        },
        {
            header: { key: 'created_by', label: 'created_by.label' },
            cell: 'created_by',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: false },
            settings: {
                tooltip: (row) => {
                    if (row.created_by) {
                        const user = this.createdBy.get(row.created_by);
                        if (user) return user.name + ' ' + user.lastname;
                    }
                    return 'Invian';
                },
                avatar: (row) => {
                    if (row.created_by) {
                        const user = this.createdBy.get(row.created_by);
                        if (user) {
                            return {
                                id: user?.id,
                                name: user?.name,
                                lastname: user?.lastname,
                                avatar_url:
                                    user?.avatar_url === 'invian-sources/images/profile.png'
                                        ? undefined
                                        : (user?.avatar_url ?? undefined),
                            };
                        }
                    }
                    return {
                        id: 0,
                        name: 'Invian',
                    };
                },
            },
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
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'campaigns',
        params: {
            fields: [
                'id',
                'name',
                'start_date',
                'finish_date',
                'responsable.users_id',
                'responsable.id',
                'responsable.name',
                'responsable.lastname',
                'responsable.avatar_url',
                'advertiser.id',
                'advertiser.name',
                'total',
                'created_by',
                'created_at',
            ],
            contains: { fields: ['name'] },
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'responsables',
            label: 'sales_executive.label',
            cleanable: true,
            multiple: false,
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
            multiple: false,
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
        {
            type: 'fast',
            filter: 'created_by',
            label: 'created_by.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'user.id',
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
                },
            },
        },
    ];

    public selectedFilters: Filters = {};

    public campaignCreatedBy = new Map<number, number>();

    public createdBy = new Map<number, Person>();

    public campaignTransactions = new Map<number, { in: number; out: number }>();

    public campaignMaterials = new Map<number, { in: number; out: number }>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService,
        private personService: PersonService,
        private transactionsCampaignsService: TransactionsCampaignsService,
        private invianFiltersService: InvianFiltersService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.sort) {
            this.sort = savedFilters.sort;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.sort', { [this.sort.active]: this.sort.direction })
            );
        }

        if (savedFilters.search) {
            this.search = savedFilters.search;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', this.search));
        }

        if (savedFilters.selectedFilters) {
            this.selectedFilters = savedFilters.selectedFilters;
            assign(this.serviceParams.params, this.selectedFilters);
            this.serviceParams = cloneDeep(this.serviceParams);
        }
    }

    private saveFilters(): void {
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('search', this.search);
        this.invianFiltersService.set('selectedFilters', this.selectedFilters);
    }

    private getPersons(): void {
        const userIds = new Set<number>(Array.from(this.campaignCreatedBy.values()));

        userIds.forEach((id) => {
            if (this.createdBy.has(id)) {
                userIds.delete(id);
            }
        });

        if (userIds.size === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: Array.from(userIds),
        };

        this.personService.getPersons(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((person) => {
                        this.createdBy.set(person.user.id, person);
                    });
                }
            },
        });
    }

    private getCampaignsTransactions(): void {
        const campaignsIds = new Set<number>();

        this.campaignTransactions.forEach((value, key) => {
            campaignsIds.add(key);
        });

        if (campaignsIds.size === 0) return;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: Array.from(campaignsIds),
        };

        this.transactionsCampaignsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((transaction) => {
                        // Set transactions
                        const transactions = this.campaignTransactions.get(transaction.campaign.id) || {
                            in: 0,
                            out: 0,
                        };
                        transactions.in += transaction.transaction.transactions_type === 'in' ? 1 : 0;
                        transactions.out += transaction.transaction.transactions_type === 'out' ? 1 : 0;
                        this.campaignTransactions.set(transaction.campaign.id, transactions);

                        // Set materials
                        const materials = this.campaignMaterials.get(transaction.campaign.id) || { in: 0, out: 0 };
                        materials.in +=
                            transaction.transaction.transactions_type === 'in'
                                ? transaction.transaction.total_materials
                                : 0;
                        materials.out -=
                            transaction.transaction.transactions_type === 'out'
                                ? transaction.transaction.total_materials
                                : 0;
                        this.campaignMaterials.set(transaction.campaign.id, materials);
                    });
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value;
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
        this.saveFilters();
    }

    public add(): void {
        this.router.navigate(['settings/warehouses/materials-reception/details']);
    }

    /**
     * Handle range dates change
     * @param value : DateRange<Date> - range dates value
     */
    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.selectedFilters, 'ranges', null);
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.ranges', null));
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            };

            set(this.selectedFilters, 'ranges', ranges);
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.ranges', ranges));
        }
        this.saveFilters();
    }

    public onFilterSelected(value: Filters): void {
        assign(this.selectedFilters, value);
        assign(this.serviceParams.params, value);
        this.serviceParams = cloneDeep(this.serviceParams);
        this.saveFilters();
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.saveFilters();
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
        this.saveFilters();

        if (this.columns.find((column) => column.header.key === 'created_by')?.hide?.visible) {
            this.getPersons();
        }
    }

    public onSelectRow(data: Campaign): void {
        this.router.navigate(['/settings/warehouses/materials-reception/details', data.id]);
    }

    public getPaginatedDataSource(data: Campaign[]): void {
        if (data.length === 0) return;

        this.campaignTransactions.clear();
        this.campaignMaterials.clear();

        data.forEach((campaign) => {
            if (campaign.created_by) {
                this.campaignCreatedBy.set(campaign.id, campaign.created_by);
            }

            this.campaignTransactions.set(campaign.id, { in: 0, out: 0 });
            this.campaignMaterials.set(campaign.id, { in: 0, out: 0 });
        });

        if (this.columns.find((column) => column.header.key === 'created_by')?.hide?.visible) {
            this.getPersons();
        }

        this.getCampaignsTransactions();
    }

    public copyToClipboard(data: Campaign): void {
        let text = '';

        const status = this.getStatus(
            this.campaignMaterials.get(data.id)?.in ?? 0,
            this.campaignMaterials.get(data.id)?.out ?? 0
        );

        this.translateService
            .get([
                'campaign.label',
                'advertiser.label',
                'range_dates.label',
                'sales_executive.label',
                'faces.label',
                'inbounds.label',
                'outbounds.label',
                'status.label',
                status + '.label',
            ])
            .subscribe((translations) => {
                text += `${translations['campaign.label']}: ${data.name}\n`;
                text += `${translations['advertiser.label']}: ${data.advertiser.name}\n`;
                text += `${translations['range_dates.label']}: ${Dates.format(data.start_date, DateFormat.DATE_01)} - ${Dates.format(
                    data.finish_date,
                    DateFormat.DATE_01
                )}\n`;
                text += `${translations['sales_executive.label']}: ${data.responsable.name} ${data.responsable.lastname}\n`;
                text += `${translations['faces.label']}: ${data.total.faces_digital + data.total.faces_static}\n`;
                text += `${translations['inbounds.label']}: ${this.campaignMaterials.get(data.id)?.in ?? 0}\n`;
                text += `${translations['outbounds.label']}: ${this.campaignMaterials.get(data.id)?.out ?? 0}\n`;
                text += `${translations['status.label']}: ${translations[status + '.label']}\n`;
            });

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public getAdvance(inbound: number, outbound: number): number {
        if (inbound === 0) return 0;

        return (outbound / inbound) * 100;
    }

    public getStatus(inbound: number, outbound: number): string {
        if (outbound === 0) return 'pending';

        if (inbound > outbound) {
            return 'partial';
        }

        if (inbound === outbound) {
            return 'total';
        }

        return 'error';
    }

    public getColorByStatus(status: string, type: 'soft' | 'fill' | 'text' | 'circle'): string {
        switch (status) {
            case 'total':
                switch (type) {
                    case 'soft':
                        return 'bg-success-50 dark:bg-white dark:bg-opacity-5 border-success-500';
                    case 'fill':
                        return 'bg-success-500';
                    case 'text':
                        return 'text-success-500';
                    case 'circle':
                        return 'bg-success-500 shadow-success-500/50';
                    default:
                        return '';
                }
            case 'partial':
                switch (type) {
                    case 'soft':
                        return 'bg-warning-50 dark:bg-white dark:bg-opacity-5 border-warning-500';
                    case 'fill':
                        return 'bg-warning-500';
                    case 'text':
                        return 'text-warning-500';
                    case 'circle':
                        return 'bg-warning-500 shadow-warning-500/50';
                    default:
                        return '';
                }
            case 'pending':
                switch (type) {
                    case 'soft':
                        return 'bg-gray-50 dark:bg-white dark:bg-opacity-5 border-gray-500';
                    case 'fill':
                        return 'bg-gray-500';
                    case 'text':
                        return 'text-gray-500';
                    case 'circle':
                        return 'bg-gray-300 shadow-gray-500/50 dark:bg-gray-700';
                    default:
                        return '';
                }
            case 'error':
                switch (type) {
                    case 'soft':
                        return 'bg-error-50 dark:bg-white dark:bg-opacity-5 border-error-500';
                    case 'fill':
                        return 'bg-error-500';
                    case 'text':
                        return 'text-error-500';
                    case 'circle':
                        return 'bg-error-500 shadow-error-500/50';
                    default:
                        return '';
                }
            default:
                return '';
        }
    }
}
