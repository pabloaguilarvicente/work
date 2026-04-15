/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, effect, untracked, ViewChild } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterModule } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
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
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { DeleteDialogComponent } from '@modules/admin/cms/campaigns/campaigns-list/delete-dialog/delete-dialog.component';
import { DuplicateDialogComponent } from '@modules/admin/cms/campaigns/campaigns-list/duplicate-dialog/duplicate-dialog.component';
import { ExportDialogComponent } from '@modules/admin/cms/campaigns/campaigns-list/export-dialog/export-dialog.component';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { ReportsLogsService } from '@modules/admin/dashboard/reports-log/reports-log.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NotificationDialogComponent } from '@shared/components/dialogs/notification-dialog/notification-dialog.component';
import { NotificationData } from '@shared/components/dialogs/notification-dialog/notification-dialog.model';
import { setParams } from '@shared/functions/set-params';
import { Person } from '@shared/models/person.model';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { CampaignIntegration } from '@shared/services/campaigns/integrations/integrations.model';
import { CampaignsIntegrationsService } from '@shared/services/campaigns/integrations/integrations.service';
import { EMAIL_NAMES, EmailRequest, EMAILS } from '@shared/services/emails/emails.model';
import { EmailsService } from '@shared/services/emails/emails.service';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import {
    integrationsThirdPartyData,
    IntegrationsThirdPartyTypes,
    Origin,
} from '@shared/services/integrations/third-party/third-party.model';
import { NotificationType } from '@shared/services/notifications/notifications.model';
import { NotificationsService } from '@shared/services/notifications/notifications.service';
import { PageSizeService } from '@shared/services/page-size.service';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { chain } from 'lodash';
import { assign, cloneDeep, concat as concatLodash, forIn, groupBy, set } from 'lodash-es';
import { catchError, concat, Observable, of, tap } from 'rxjs';

interface Filters {
    campaign_date?: string;
    ranges?: DateRange<string>;
    campaign_date_status?: string;
    responsables?: number;
    advertisers?: number;
    created_by?: number;
}

@Component({
    selector: 'app-campaigns-list',
    templateUrl: './campaigns-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        TranslateModule,
        MatMenuModule,
        MatBadgeModule,
        LowerCasePipe,
        RouterModule,
        MatProgressSpinnerModule,
        InvianSearchOptionComponent,
        InvianBreadCrumbComponent,
        InvianCallbackPipe,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianCurrenciesPipe,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianNumbersPipe,
    ],
})
export class CampaignsListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';
    private persons: Person[] = [];
    private readonly currencyCode: string = Currencies.getCurrency();

    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public counterData: [string, number][] = [];
    public dataSource: Campaign[] = [];
    public notifications = new Map<number, number>();
    public campaignIntegrations = new Map<number, CampaignIntegration[]>();
    public readonly integrationIds = IntegrationId;

    public loading = {
        table: true,
        campaign: new Set<number>(),
        export: false,
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'responsable', label: 'sales_executive.label' },
            cell: 'responsable.avatar_url',
            type: 'avatar',
            sortable: false,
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
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'contract_code', label: 'contract_code.label' },
            cell: 'contract_code',
            type: 'text',
            sortable: true,
            hide: { label: 'contract_code.label', visible: false },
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
        {
            header: { key: 'operation.name', label: 'operation_type.label' },
            cell: 'operation.name',
            type: 'text',
            sortable: true,
            hide: { label: 'operation_type.label', visible: true },
        },
        {
            header: { key: 'amount', label: 'negotiated_price.label' },
            cell: 'amount',
            type: 'template',
            sortable: true,
            hide: { label: 'negotiated_price.label', visible: false },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'template',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'integrations', label: 'integrations.label' },
            cell: 'integrations',
            type: 'template',
            sortable: false,
            hide: { label: 'integrations.label', visible: false },
        },
        {
            header: { key: 'total.arts', label: 'arts.label' },
            cell: 'total.arts',
            type: 'text',
            sortable: false,
            hide: { label: 'arts.label', visible: true },
        },
        {
            header: { key: 'total.faces', label: 'faces.label' },
            cell: 'total.faces',
            type: 'template',
            sortable: false,
            hide: { label: 'faces.label', visible: true },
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
                        const user = this.persons.find((value) => value.user.id === row.created_by);
                        if (user) return user.name + ' ' + user.lastname;
                    }
                    return 'Invian';
                },
                avatar: (row) => {
                    if (row.created_by) {
                        const user = this.persons.find((value) => value.user.id === row.created_by);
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
            header: { key: 'notifications', label: '' },
            cell: 'notifications',
            type: 'template',
            sortable: false,
            hide: { label: 'notifications.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public filterColumns: FilterColumns[] = [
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
        {
            type: 'fast',
            filter: 'operation_types',
            label: 'operation_types.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: 'description',
            },
            serviceParams: {
                route: 'types/operations',
                params: {
                    fields: ['id', 'name', 'description'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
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
        {
            type: 'fast',
            filter: 'origins',
            label: 'origin.label',
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            cleanable: true,
            multiple: true,
            dataSource: [
                {
                    key: Origin.INVIAN,
                    name: 'integrations.viiamanager',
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
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private campaignsService: CampaignsService,
        private profileService: ProfileService,
        private invianFiltersService: InvianFiltersService,
        public pageSizeService: PageSizeService,
        private integrationsService: IntegrationsService,
        private personService: PersonService,
        private emailsService: EmailsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignsFacesService: CampaignsFacesService,
        private reportsLogsService: ReportsLogsService,
        private notificationsService: NotificationsService,
        private campaignsIntegrationsService: CampaignsIntegrationsService
    ) {
        effect(() => {
            this.notificationsService.notificationRefresh();
            untracked(() => this.getNotifications());
        });
    }

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getOrigins();
        this.getCampaigns();
        this.getCounterData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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

        const campaignDate = Dates.format(new Date(), DateFormat.DATE_01);

        if (savedFilters.selectedFilters) {
            set(savedFilters.selectedFilters, 'campaign_date', campaignDate);
            this.selectedFilters = savedFilters.selectedFilters;
        }

        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    /**
     * Get origins of the campaigns
     */
    private getOrigins(): void {
        const haveMercadooh =
            this.profileService.profile.client?.services?.find((service) => service.id === ServiceId.MERCADOOH) !==
            undefined;

        const columnIndex: number = this.filterColumns.findIndex((column) => column.filter === 'origins');

        if (columnIndex === -1 || !this.filterColumns[columnIndex]) return;

        if (haveMercadooh && this.filterColumns[columnIndex].dataSource) {
            this.filterColumns[columnIndex].dataSource?.push({
                key: Origin.MERCADOOH,
                name: 'services.mercadooh',
            });
        }

        const params = {
            fields: ['id', 'third_party', 'enabled'],
            sort: { 'third_party.name': SortDirection.ASC },
            paginate: false,
            third_party_types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
            ],
        };

        this.integrationsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((integration) => {
                    if (this.filterColumns[columnIndex].dataSource) {
                        this.filterColumns[columnIndex].dataSource?.push({
                            key: integrationsThirdPartyData[integration.third_party.id].key,
                            name: integrationsThirdPartyData[integration.third_party.id].label,
                        });
                    }
                });

                this.filterColumns[columnIndex].dataSource = cloneDeep(this.filterColumns[columnIndex].dataSource);
            },
        });
    }

    private getCounterData() {
        this.campaignsService.getCampaignStatus(this.selectedFilters).subscribe({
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

    private getCampaigns(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.table = true;

        this.campaignsService.getCampaigns(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading.table = false;

                // Se usa la informacion en el listado y envio de notificaciones
                this.getPersons();

                this.getNotifications();

                this.getCampaignIntegrations();
            },
            error: () => {
                this.loading.table = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: [
                'id',
                'name',
                'contract_code',
                'advertiser.name',
                'operation.name',
                'responsable',
                'origin',
                'start_date',
                'finish_date',
                'amount',
                'status',
                'created_at',
                'created_by',
                'total',
                'description',
                'enabled',
            ],
            contains: {
                fields: ['name', 'contract_code'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(defaultParams, this.selectedFilters);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('selectedFilters', this.selectedFilters);

        return params;
    }

    private getPersons(): void {
        const users = chain(this.dataSource)
            .map('created_by')
            .uniq()
            .filter((id) => id !== null)
            .difference(this.persons.map((person) => person.user.id))
            .value();

        if (users.length === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: users,
        };
        this.personService.getPersons(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.persons = concatLodash(response.data, this.persons);
                }
            },
        });
    }

    /**
     * Get notifications for campaigns
     * Para filtrar las notificaciones de caras afectadas, es necesario enviar los ids de las campañas, el tipo de notificación
     * y el usuario que las recibe.
     */
    private getNotifications(): void {
        const userId = this.profileService.profile.id;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            types: [
                NotificationType.AFFECTED_CAMPAIGN,
                NotificationType.CAMPAIGN_DETAIL,
                NotificationType.CAMPAIGN_DIVISIONS,
                NotificationType.AFFECTED_CAMPAIGNS_SUMMARY,
            ],
            references_ids: this.dataSource.map((campaign) => campaign.id),
            read: false,
            users: userId,
        };
        this.notificationsService.get(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    const grouped = groupBy(response.data, (item) => item.notification.reference_id);

                    forIn(grouped, (value, key) => {
                        this.notifications.set(parseInt(key), value.length);
                    });
                }
            },
        });
    }

    private getCampaignIntegrations(): void {
        if (!this.columns.find((column) => column.header.key === 'integrations')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            campaigns: this.dataSource.map((campaign) => campaign.id),
        };
        this.campaignsIntegrationsService.getAll(params).subscribe({
            next: (response) => {
                const grouped = groupBy(response.data, (item) => item.campaign.id);

                forIn(grouped, (value, key) => {
                    this.campaignIntegrations.set(parseInt(key), value);
                });
            },
        });
    }

    private campaign2String(obj: Campaign): string {
        let texto = '';

        texto += `${this.translateService.instant('campaign.label')}: ${obj.name}\n`;
        texto += `${this.translateService.instant('advertiser.label')}: ${obj.advertiser.name}\n`;
        texto += `${this.translateService.instant('range_dates.label')}: ${Dates.format(
            obj.start_date,
            DateFormat.DATE_03
        )} - ${Dates.format(obj.finish_date, DateFormat.DATE_03)}\n`;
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

    private deleteCampaign(id: number): void {
        this.campaignsService.deleteCampaign(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.campaign.delete(id);
                this.getCampaigns();
                this.getCounterData();
            },
            error: () => {
                this.loading.campaign.delete(id);
            },
        });
    }

    private getCampaignArts(id: number, data: any): Observable<any> {
        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            campaigns: id,
        };
        return this.campaignsArtsService.get(params).pipe(
            tap((response) => {
                set(
                    data,
                    'contents.arts',
                    response.data?.map((item) => {
                        return {
                            name: item?.art?.name,
                            path: item?.art?.path,
                            type: item?.art?.type,
                        };
                    })
                );
            }),
            catchError(() => of([]))
        );
    }

    private getCampaignFaces(id: number, data: any): Observable<any> {
        const params = {
            fields: [],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            campaigns: id,
        };
        return this.campaignsFacesService.getCampaignsUnitsFaces(params).pipe(
            tap((response) => {
                set(
                    data,
                    'contents.faces',
                    response.data?.map((item) => {
                        return {
                            name: item?.unit?.name,
                            face_type: item?.face?.type?.name,
                            element_type: item?.face?.type_element,
                            city_name: item?.city?.name,
                            unit_type: item?.unit?.type?.name,
                            image_url: item?.face?.image_url,
                        };
                    })
                );
            }),
            catchError(() => of([]))
        );
    }

    private getCampaignReports(id: number, data: any): Observable<any> {
        const params = {
            fields: ['id', 'name', 'type', 'size', 'url'],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: id,
        };
        return this.reportsLogsService.getReportsLogs(params).pipe(
            tap((response) => {
                set(
                    data,
                    'contents.reports',
                    response.data?.map((item: any) => {
                        return {
                            name: item.name,
                            url: item.url,
                            type: item.type,
                            size: item.size,
                        };
                    })
                );
            }),
            catchError(() => of([]))
        );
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

    public getSelection(value: Filters): void {
        assign(this.selectedFilters, value);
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

        this.getCampaignIntegrations();
    }

    public selecte(data: Campaign): void {
        this.router.navigate(['/cms/campaigns/details', data.id]);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getCampaigns();
    }

    public getStatus(status: string, startDate: string, finishDate: string): string {
        if (!startDate || !finishDate || status === 'finalized') {
            return 'finalized';
        }

        const currentDate = new Date();
        const start = new Date(Dates.startOfDay(startDate));
        const finish = new Date(Dates.endOfDay(finishDate));

        if (currentDate > finish) {
            return 'finalized';
        }

        if (currentDate > start && currentDate < finish) {
            return 'published';
        }

        return 'pending';
    }

    public copyToClipboard(data: Campaign): void {
        const texto = this.campaign2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public openDialogToDelete(data: Campaign) {
        this.loading.campaign.add(data.id);

        this.matDialog
            .open(DeleteDialogComponent, {
                data,
                panelClass: 'p-0-dialog',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((response: string) => {
                if (response === 'confirmed') {
                    this.deleteCampaign(data.id);
                } else {
                    this.loading.campaign.delete(data.id);
                }
            });
    }

    public duplicateCampaign(data: Campaign): void {
        this.matDialog.open(DuplicateDialogComponent, {
            data: data,
            width: '100%',
            maxWidth: '400px',
            autoFocus: false,
        });
    }

    public divideCampaign(data: Campaign): void {
        this.router.navigate(['/cms/campaigns/division', data.id]);
    }

    public onExportDialog(type: string, data?: Campaign): void {
        if (data) this.loading.campaign.add(data.id);
        if (!data) this.loading.export = true;

        this.matDialog
            .open(ExportDialogComponent, {
                data: {
                    type: type,
                    campaign: data,
                    filters: this.selectedFilters,
                },
                width: '100%',
                maxWidth: '400px',
                autoFocus: false,
            })
            .beforeClosed()
            .subscribe(() => {
                if (data) this.loading.campaign.delete(data.id);
                if (!data) this.loading.export = false;
            });
    }

    public isDeletableMessage(campaign: Campaign): string | null {
        if (campaign.origin !== Origin.INVIAN) {
            return 'campaign.not_from_invian';
        }

        const status = this.getStatus(campaign.status, campaign.start_date, campaign.finish_date);

        if (status === 'published') {
            return 'campaign.is_published';
        }

        if (status === 'finalized') {
            return 'campaign.is_finalized';
        }

        return null;
    }

    public isDivisibleMessage(campaign: Campaign): string | null {
        if (campaign.origin !== Origin.INVIAN) {
            return 'campaign.not_from_invian';
        }

        const status = this.getStatus(campaign.status, campaign.start_date, campaign.finish_date);

        if (status === 'finalized') {
            return 'campaign.is_finalized';
        }

        return null;
    }

    public onNotificationDialog(campaign: Campaign): void {
        const emails = new Set<string>();
        const persons = [];

        if (campaign.responsable) {
            emails.add(campaign.responsable.email);
            persons.push(campaign.responsable);
        }

        if (campaign.created_by) {
            const user = this.persons.find((value) => value.user.id === campaign.created_by);

            if (user) {
                emails.add(user.email);

                if (persons.findIndex((p) => p.id === user.id) === -1) {
                    persons.push(user);
                }
            }
        }

        const dialogRef = this.matDialog.open(NotificationDialogComponent, {
            width: '95%',
            maxWidth: '600px',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                emails: Array.from(emails),
                persons: persons,
            },
        });

        dialogRef.afterClosed().subscribe((result: NotificationData | null) => {
            if (!result) return;

            const notification = result;

            const params: EmailRequest = {
                service: EMAILS[EMAIL_NAMES.CAMPAIGN_DETAIL].service,
                action: EMAILS[EMAIL_NAMES.CAMPAIGN_DETAIL].action,
                emails: notification?.emails ?? [],
                subject: notification?.subject,
                message: notification?.message,
                data: null,
            };

            params.data = {
                id: campaign.id,
                name: campaign.name,
                description: campaign.description,
                start: campaign.start_date,
                end: campaign.finish_date,
                status: campaign.status,
                advertiser: campaign.advertiser,
                summary: {
                    arts: campaign.total?.arts ?? 0,
                    faces: (campaign.total?.faces_digital ?? 0) + (campaign.total?.faces_static ?? 0),
                    reports: campaign.total?.reports ?? 0,
                },
                contents: null,
            };

            const observables: Observable<any>[] = [];

            observables.push(this.getCampaignArts(campaign.id, params.data));
            observables.push(this.getCampaignFaces(campaign.id, params.data));
            observables.push(this.getCampaignReports(campaign.id, params.data));

            concat(...observables).subscribe({
                complete: () => {
                    this.emailsService.create(params).subscribe({
                        next: () => {
                            this.invianMessages.success('send_notification.success');
                            this.notificationsService.setNotificationRefresh();
                        },
                    });
                },
            });
        });
    }
}
