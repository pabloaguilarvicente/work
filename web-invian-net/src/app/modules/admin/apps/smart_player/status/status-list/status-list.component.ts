/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { LastIncidencesDialogComponent } from '@modules/admin/apps/pop/status/status-list/last-incidences/last-incidences.component';
import {
    LicencesIntegration,
    LicencesIntegrationStatus,
} from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/licences-integrations.model';
import { LicencesIntegrationsService } from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/licences-integrations.service';
import {
    Dimension,
    ScreenPosition,
    SmartPlayerArt,
    SmartPlayerLicence,
} from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/smart_player/settings/licences/licences.service';
import { CampaignsDialogComponent } from '@modules/admin/apps/smart_player/status/status-list/dialogs/campaigns-dialog/campaigns-dialog.component';
import { SchedulesDialogComponent } from '@modules/admin/apps/smart_player/status/status-list/dialogs/schedules-dialog/schedules-dialog.component';
import { PlaylistService } from '@modules/admin/cms/playlist/playlist.service';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { BasicSelector } from '@shared/models/simple.model';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsThirdPartyTypes } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { AdmoohSVGComponent } from '@shared/svgs/integrations/admooh/admooh.component';
import { AdsmovilOohSVGComponent } from '@shared/svgs/integrations/adsmovil-ooh/adsmovil-ooh.component';
import { BeeyondSVGComponent } from '@shared/svgs/integrations/beeyond/beeyond.component';
import { HivestackSVGComponent } from '@shared/svgs/integrations/hivestack/hivestack.component';
import { IvcSVGComponent } from '@shared/svgs/integrations/ivc-svg/ivc-svg.component';
import { LatinAdSVGComponent } from '@shared/svgs/integrations/latin-ad/latin-ad.component';
import { MagniteSVGComponent } from '@shared/svgs/integrations/magnite/magnite.component';
import { OutconSVGComponent } from '@shared/svgs/integrations/outcon/outcon.component';
import { PlaceExchangeSVGComponent } from '@shared/svgs/integrations/place-exchange/place-exchange.component';
import { VioohSVGComponent } from '@shared/svgs/integrations/viooh/viooh.component';
import { VistarMediaSVGComponent } from '@shared/svgs/integrations/vistar-media/vistar-media.component';
import { differenceInMinutes } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { interval, Subject, takeUntil } from 'rxjs';

import { ArtsDialogComponent } from './dialogs/arts-dialog/arts-dialog.component';

interface Filters {
    element_types?: string;
    unit_types?: number[];
    cities?: number[];
    face_types?: number[];
    status?: string | null;
    tags?: number | number[];
    [key: string]: any;
}

interface StatusSummary {
    status: 'active' | 'inactive' | 'undefined';
    total: number;
}

type IntegrationStatus = LicencesIntegrationStatus | 'empty_day' | 'sold_day' | 'without_connection';

@Component({
    selector: 'app-status-list',
    templateUrl: './status-list.component.html',
    imports: [
        LowerCasePipe,
        RouterLink,
        NgClass,
        NgStyle,
        NgTemplateOutlet,
        AsyncPipe,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatPaginatorModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterOptionMenusComponent,
        InvianFilterSimpleMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianProgressBarComponent,
        InvianNumbersPipe,
        HivestackSVGComponent,
        PlaceExchangeSVGComponent,
        OutconSVGComponent,
        AdmoohSVGComponent,
        AdsmovilOohSVGComponent,
        IvcSVGComponent,
        LatinAdSVGComponent,
        BeeyondSVGComponent,
        MagniteSVGComponent,
        VioohSVGComponent,
        VistarMediaSVGComponent,
    ],
    providers: [InvianTimeAgoPipe],
})
export class StatusListComponent implements AfterViewInit, OnDestroy, OnInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = null;
    private filtersSelected: Filters = {};
    private stopLicencesStatusInterval = new Subject<void>();
    public filterColumns: FilterColumns[] = [];

    public faceTags = new Map<number, FaceTag[]>();
    public dataSource: SmartPlayerLicence[] = [];
    public loading = true;
    public licencesLoading = new Set<number>();
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public viewMode: 'list' | 'player_face' | 'player_dimensions' | 'player_screenshots' = 'list';
    public licenceIntegrations = new Map<number, LicencesIntegration[]>();
    public integrationIds = IntegrationId;
    public currentDate = new Date();
    public arts = new Map<number, SmartPlayerArt[]>();
    public statusSummary: StatusSummary[] = [];
    public statusSummaryLoading = signal(false);
    public unitDevices = new Map<number, UnitDevice>();

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'tags', label: 'tags.label' },
            cell: 'tags',
            type: 'template',
            sortable: false,
            hide: { label: 'tags.label', visible: false },
        },
        {
            header: { key: 'last_checked_at', label: 'last_connection.label' },
            cell: 'last_checked_at',
            type: 'template',
            sortable: false,
            hide: { label: 'last_connection.label', visible: true },
        },
        {
            header: { key: 'arts_download', label: 'download.arts' },
            cell: 'arts_download',
            type: 'template',
            sortable: false,
            hide: { label: 'download.arts', visible: true },
        },
        {
            header: { key: 'schedule.name', label: 'schedule.label' },
            cell: 'schedule.name',
            type: 'template',
            sortable: false,
            hide: { label: 'schedule.label', visible: true },
        },
        {
            header: { key: 'playlist_sort_type', label: 'playlist_sort_type.label' },
            cell: 'playlist_sort_type',
            type: 'template',
            sortable: false,
            hide: { label: 'playlist_sort_type.label', visible: false },
        },
        {
            header: { key: 'integrations', label: 'integrations.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'integrations.label', visible: true },
        },
        {
            header: { key: 'player.version', label: 'player.version' },
            cell: 'version',
            type: 'template',
            sortable: false,
            hide: { label: 'player.version', visible: false },
        },
        {
            header: { key: 'player.version_updated_at', label: 'player.last_update' },
            cell: 'version_updated_at',
            type: 'template',
            sortable: false,
            hide: { label: 'player.last_update', visible: false },
        },
        {
            header: { key: 'invian.version', label: 'invian.version' },
            cell: 'current_version',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.version', visible: false },
        },
        {
            header: { key: 'invian.version_updated_at', label: 'invian.last_update' },
            cell: 'version_updated_at',
            type: 'template',
            sortable: false,
            hide: { label: 'invian.last_update', visible: false },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: false },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public statusSelectorConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'up',
                label: 'active.label',
            },
            {
                value: 'down',
                label: 'inactive.label',
            },
            {
                value: 'unknown',
                label: 'undefined.label',
            },
        ],
    };

    public defaultFilterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            multiple: true,
            searchable: true,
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
        },
        {
            type: 'fast',
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/faces/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private invianFiltersService: InvianFiltersService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private translateService: TranslateService,
        private licencesService: LicencesService,
        private licencesIntegrationsService: LicencesIntegrationsService,
        private playListService: PlaylistService,
        private timeAgoPipe: InvianTimeAgoPipe,
        private faceTagsService: FaceTagsService,
        private tagsService: TagsService,
        private unitsDevicesService: UnitsDevicesService
    ) {}

    ngOnInit(): void {
        this.createAdvancedFilters();
    }

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getSmartPlayerStatus();
        this.getStatusSummary();
    }

    ngOnDestroy(): void {
        this.stopLicencesStatusInterval.next();
        this.stopLicencesStatusInterval.complete();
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

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getSmartPlayerStatus(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.licencesService.getAll(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;

                this.getIntegrations();
                this.getLicencesStatusUpdate();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('filtersSelected', this.filtersSelected);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return params;
    }

    /**
     * Get integrations by licence
     */
    private getIntegrations(): void {
        if (this.dataSource.length === 0) return;

        const ids = new Set<number>();

        this.dataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) return;

        this.licenceIntegrations.clear();

        const params = {
            fields: [
                'id',
                'synchronized_at',
                'synchronized_status',
                'last_sale_at',
                'licence.id',
                'integration.id',
                'integration.third_party.id',
                'integration.third_party.name',
                'integration.enabled',
            ],
            sort: { 'integration.third_party.id': SortDirection.ASC },
            licences: Array.from(ids),
            third_party_types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
                IntegrationsThirdPartyTypes.AUDIT,
            ],
            paginate: false,
        };
        this.licencesIntegrationsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((data) => {
                    if (!this.licenceIntegrations.has(data.licence.id)) {
                        this.licenceIntegrations.set(data.licence.id, [data]);
                    } else {
                        const integrations = this.licenceIntegrations.get(data.licence.id);
                        if (!integrations) return;
                        integrations.push(data);
                        this.licenceIntegrations.set(data.licence.id, integrations);
                    }
                });
            },
        });
    }

    /**
     * Get licences status update every 2 minutes
     */
    private getLicencesStatusUpdate(): void {
        this.stopLicencesStatusInterval.next();

        // Start the automatic interval to check for updates every 2 minutes
        interval(120_000)
            .pipe(takeUntil(this.stopLicencesStatusInterval))
            .subscribe(() => {
                this.licencesService.getAll(this.getParams()).subscribe({
                    next: (response) => {
                        this.dataSource = response.data;

                        this.getIntegrations();
                    },
                });
            });
    }

    /**
     * Get status summary of licences
     * TODO: This should be moved to a service and optimized to avoid multiple calls
     */
    private getStatusSummary(): void {
        this.statusSummaryLoading.set(true);
        this.statusSummary = [
            { status: 'active', total: 0 },
            { status: 'inactive', total: 0 },
            { status: 'undefined', total: 0 },
        ];

        const queryParams = {
            fields: ['is_active', 'last_checked_at'],
            paginate: false,
        };

        const params = setParams(queryParams, this.filtersSelected);

        this.licencesService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((data) => {
                    if (data.last_checked_at === null) {
                        this.statusSummary[2].total += 1; // 'undefined'
                        return;
                    }

                    const lastCheckedDate = new Date(data.last_checked_at);
                    const currentDate = new Date();
                    const diffInMinutes = differenceInMinutes(currentDate, lastCheckedDate);

                    if (diffInMinutes > 60) {
                        this.statusSummary[1].total += 1; // 'inactive'
                    } else {
                        this.statusSummary[0].total += 1; // 'active'
                    }
                });

                this.statusSummary = this.statusSummary.filter((status) => status.total > 0);
                this.statusSummaryLoading.set(false);
            },
            error: () => {
                this.statusSummaryLoading.set(false);
            },
        });
    }

    private getPlaylistArts(): void {
        if (this.dataSource.length === 0) return;

        const ids = new Set<number>();

        this.dataSource.forEach((item) => {
            const artsGroup = this.arts.get(item.id) || [];

            if (artsGroup.length === 0 || artsGroup.some((art) => art.downloaded_at === null)) {
                ids.add(item.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: [],
            licences: Array.from(ids),
            paginate: false,
            date_at: Dates.format(new Date(), DateFormat.DATE_01),
        };

        this.licencesService.getPlaylistArts(params).subscribe({
            next: (response) => {
                Array.from(ids).forEach((licences_id) => {
                    this.arts.set(licences_id, []);
                });

                response.data.forEach((data) => {
                    const { licences_id } = data;

                    const artsGroup = this.arts.get(licences_id) || [];
                    artsGroup.push(data);

                    this.arts.set(licences_id, artsGroup);
                });
            },
        });
    }

    private getIntegrationStatus(item: LicencesIntegration): IntegrationStatus {
        const now = new Date();

        // Si hay error, retornar rojo inmediatamente
        if (item.synchronized_status === 'error') {
            return 'error';
        } else {
            // Verificar si hay conexión reciente (synchronized_at)
            if (item.synchronized_at) {
                const lastConnectionDate = new Date(item.synchronized_at);
                const hoursSinceConnection = differenceInMinutes(now, lastConnectionDate) / 60;

                // Si la última conexión es menor a 24 horas
                if (hoursSinceConnection < 24) {
                    // Verificar si hay ventas
                    if (item.last_sale_at) {
                        const lastSaleDate = new Date(item.last_sale_at);
                        const hoursSinceSale = differenceInMinutes(now, lastSaleDate) / 60;

                        // Si hay ventas en la última hora -> VERDE CLARO
                        if (hoursSinceSale < 1) {
                            return 'sold';
                        }
                        // Si hay ventas en el último día (pero no en la última hora) -> VERDE OSCURO
                        else {
                            return 'sold_day';
                        }
                    } else {
                        // No hay ventas en el último día pero hay conexión reciente -> GRIS
                        return 'empty_day';
                    }
                } else {
                    // Conexión mayor a 24 horas -> AMARILLO
                    return 'without_connection';
                }
            } else {
                // Sin conexión registrada -> AMARILLO
                return 'without_connection';
            }
        }
    }

    private getIntegrationStatusClassByStatus(status: IntegrationStatus): string {
        switch (status) {
            case 'error':
                return 'fill-error-500';
            case 'sold':
                return 'fill-success-500';
            case 'sold_day':
                return 'fill-success-700';
            case 'empty':
                return 'fill-gray-300';
            case 'empty_day':
                return 'fill-gray-500';
            case 'without_connection':
                return 'fill-warning-500';
            default:
                return 'fill-warning-500';
        }
    }

    private getIntegrationStatusMessageByStatus(status: IntegrationStatus): string {
        switch (status) {
            case 'error':
                return this.translateService.instant('integration.with_errors');
            case 'sold':
                return this.translateService.instant('integration.with_sales');
            case 'sold_day':
                return this.translateService.instant('integration.with_sales');
            case 'empty':
                return this.translateService.instant('integration.without_sales');
            case 'empty_day':
                return this.translateService.instant('integration.without_sales');
            case 'without_connection':
                return this.translateService.instant('integration.without_sales_today');
            default:
                return this.translateService.instant('integration.without_sales_today');
        }
    }

    private getTags(): void {
        if (!this.columns.find((column) => column.header.key === 'tags')?.hide?.visible) return;

        if (this.dataSource.length === 0) return;

        const params = {
            fields: ['id', 'tag.name', 'face.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            faces: this.dataSource.map((item) => item.face.id),
        };
        this.faceTagsService.getFaceTags(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        const faceTags = this.faceTags.get(item.face.id) || [];
                        if (faceTags.every((tag) => tag.id !== item.id)) {
                            faceTags.push(item);
                        }
                        this.faceTags.set(item.face.id, faceTags);
                    });
                }
            },
        });
    }

    private getUnitDevices(): void {
        const keys = ['invian.version', 'invian.version_updated_at'];
        const columns = this.columns.filter((column) => keys.includes(column.header.key));

        if (!columns.some((column) => column?.hide?.visible)) return;

        if (this.dataSource.length === 0) return;

        this.unitDevices.clear();

        const ids = new Set<number>();

        this.dataSource.forEach((item) => {
            if (item.unit.type_element !== 'static') {
                ids.add(item.unit.id);
            }
        });

        if (ids.size === 0) return;

        const params = {
            fields: ['id', 'current_version', 'version_updated_at', 'unit.id'],
            units: Array.from(ids),
            paginate: false,
        };
        this.unitsDevicesService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    this.unitDevices.set(item.unit.id, item);
                });
            },
        });
    }

    private createAdvancedFilters(): void {
        const defaultFilters = cloneDeep(this.defaultFilterColumns);

        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                if (!response) {
                    this.filterColumns = defaultFilters;
                    return;
                }

                const children = response.data.filter((tag: any) => tag.parent_id);
                const parents = response.data.filter((tag: any) => !tag.parent_id);

                parents.forEach((tag: any) => {
                    const childrenTags = children.filter((child: any) => child.parent_id === tag.id);

                    defaultFilters.push({
                        type: 'advanced',
                        filter: tag.id.toString() ?? '-',
                        label: tag.name ?? '-',
                        tooltip: childrenTags.length === 0 ? 'disabled.no_children' : '',
                        searchable: true,
                        cleanable: true,
                        multiple: false,
                        disabled: childrenTags.length === 0,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: childrenTags,
                    });
                });

                this.filterColumns = defaultFilters;
            },
            error: () => {
                this.filterColumns = defaultFilters;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        this.getTags();

        this.getUnitDevices();
    }

    public getSearch(search: string | null): void {
        this.search = search;
        this.getSmartPlayerStatus(true);
    }

    public getBackgroundColorStatus(status: string): string {
        switch (status) {
            case 'undefined':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'inactive':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            case 'active':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            default:
                return '';
        }
    }

    public getIntegrationStatusType(item: LicencesIntegration, type: string): string {
        const status = this.getIntegrationStatus(item);

        if (type === 'class') {
            return this.getIntegrationStatusClassByStatus(status);
        } else {
            const integrationName = item.integration.third_party.name;
            let statusMessage = this.getIntegrationStatusMessageByStatus(status);

            if (status !== 'error' && item.last_sale_at) {
                const saleTimeAgo = this.timeAgoPipe.transform(item.last_sale_at);

                if (status === 'sold') {
                    statusMessage += ' ' + saleTimeAgo;
                } else if (status === 'sold_day') {
                    statusMessage += '  ' + saleTimeAgo;
                }
            }

            let timeInfo = '';
            if (item.synchronized_at) {
                const timeAgo = this.timeAgoPipe.transform(item.synchronized_at);
                timeInfo = '. ' + this.translateService.instant('last_connection.label') + ' ' + timeAgo;
            }

            return `${integrationName} ${statusMessage}${timeInfo}`;
        }
    }

    public onStatusChange(value: string | null): void {
        this.filtersSelected.status = value;
        this.getSmartPlayerStatus(true);
        this.getStatusSummary();
    }

    public getFilters(values: Filters): void {
        const tags: number[] = [];

        for (const key in values) {
            if (!isNaN(parseInt(key)) && values[key] !== null) {
                tags.push(values[key]);
            }
        }

        set(this.filtersSelected, 'unit_types', values['unit_types']);
        set(this.filtersSelected, 'cities', values['cities']);
        set(this.filtersSelected, 'face_types', values['face_types']);
        set(this.filtersSelected, 'tags', tags);

        this.getSmartPlayerStatus(true);
        this.getStatusSummary();
    }

    /**
     * Change view mode
     * @param mode : 'grid' = Grid Mode, 'list' = List Mode
     */
    public toggleViewMode(mode: 'list' | 'player_face' | 'player_dimensions' | 'player_screenshots'): void {
        if (this.viewMode === mode) {
            return;
        }
        this.viewMode = mode;
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getSmartPlayerStatus(true);
    }

    public getScreenPositionIsInvalid(data: SmartPlayerLicence): boolean {
        const screenPosition = data.screen_position;

        const position: ScreenPosition = { x: 0, y: 0 };

        if (data.device.display) {
            position.x = data.device.display.width - data.dimension.width;
            position.y = data.device.display.height - data.dimension.height;
        }

        return (
            screenPosition.x < 0 ||
            screenPosition.y < 0 ||
            screenPosition.x > position.x ||
            screenPosition.y > position.y
        );
    }

    public getScreenDimensions(data: SmartPlayerLicence, card: HTMLDivElement): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        // Container
        const containerWidth = card.clientWidth;
        const containerHeight = card.clientWidth;

        if (!data.device.display) return dimension;

        // Screen
        const sourceWidth = data.device.display.width;
        const sourceHeight = data.device.display.height;

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = Math.round((sourceHeight * containerWidth) / sourceWidth);
        } else if (sourceWidth < sourceHeight) {
            dimension.width = Math.round((sourceWidth * containerHeight) / sourceHeight);
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public getPlayerDimensions(data: SmartPlayerLicence, screenDimension: Dimension): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        // Container
        const containerWidth = screenDimension.width;
        const containerHeight = screenDimension.height;

        if (!data.device.display) return dimension;

        // Player
        const sourceWidth = data.dimension.width;
        const sourceHeight = data.dimension.height;

        // Screen
        const referenceWidth = data.device.display.width;
        const referenceHeight = data.device.display.height;

        dimension.width = Math.round((sourceWidth * containerHeight) / referenceHeight);
        dimension.height = Math.round((sourceHeight * containerWidth) / referenceWidth);

        return dimension;
    }

    public getPlayerPosition(data: SmartPlayerLicence, screenDimension: Dimension): ScreenPosition {
        const position: ScreenPosition = { x: 0, y: 0 };
        // Container
        const containerWidth = screenDimension.width;
        const containerHeight = screenDimension.height;

        if (!data.device.display) return position;

        // Screen Position
        const sourceWidth = data.screen_position.x;
        const sourceHeight = data.screen_position.y;

        // Screen
        const referenceWidth = data.device.display.width;
        const referenceHeight = data.device.display.height;

        position.x = Math.round((sourceWidth * containerHeight) / referenceHeight);
        position.y = Math.round((sourceHeight * containerWidth) / referenceWidth);

        return position;
    }

    public getFaceDimensions(data: SmartPlayerLicence, card: HTMLDivElement): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        const containerWidth = card.clientWidth;
        const containerHeight = card.clientWidth;

        if (!data.device.display) return dimension;

        const sourceWidth = data.face.measure.width;
        const sourceHeight = data.face.measure.height;

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = Math.round((sourceHeight * containerWidth) / sourceWidth);
        } else if (sourceWidth < sourceHeight) {
            dimension.width = Math.round((sourceWidth * containerHeight) / sourceHeight);
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public getPlayerFaceDimensions(data: SmartPlayerLicence, screenDimension: Dimension): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        // Container
        const containerWidth = screenDimension.width;
        const containerHeight = screenDimension.height;

        if (!data.device.display) return dimension;

        const sourceWidth = data.dimension.width;
        const sourceHeight = data.dimension.height;

        const aspectRatioPlayer = sourceWidth / sourceHeight;

        dimension.width = containerWidth;
        dimension.height = Math.round(containerWidth / aspectRatioPlayer);

        if (dimension.height > containerHeight) {
            dimension.width = Math.round(containerHeight * aspectRatioPlayer);
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public getPlayerFaceDimensionsIsInvalid(screenDimension: Dimension, playerDimension: Dimension): boolean {
        return playerDimension.width !== screenDimension.width || playerDimension.height !== screenDimension.height;
    }

    public getColors(status: 'inactive' | 'active' | 'undefined', type: 'soft' | 'fill'): string {
        switch (status) {
            case 'inactive':
                if (type === 'soft') {
                    return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500 border-error-500';
                }
                return 'bg-error-500 text-error-500';
            case 'active':
                if (type === 'soft') {
                    return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500 border-success-500';
                }
                return 'bg-success-500 text-success-500';
            case 'undefined':
                if (type === 'soft') {
                    return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-500 border-gray-500';
                }
                return 'bg-gray-500 text-gray-500';
        }
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getSmartPlayerStatus();
    }

    public onSchedulesDialog(data: SmartPlayerLicence): void {
        this.matDialog.open(SchedulesDialogComponent, {
            data: {
                label: data.unit.name,
                sublabel: data.face.type.name,
                schedule: data.schedule,
            },
            width: '100%',
            maxWidth: '400px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public viewCampaigns(data: SmartPlayerLicence): void {
        this.matDialog.open(CampaignsDialogComponent, {
            data: data,
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public getQueryParams(data: SmartPlayerLicence): { date: string; face_id: number } {
        return {
            face_id: data.face.id,
            date: Dates.format(new Date(), DateFormat.DATE_01),
        };
    }

    public onCopy(data: SmartPlayerLicence): void {
        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${data.unit.name}\n`;
        text += `${this.translateService.instant('face_type.label')}: ${data.face.type.name}\n`;
        text += `${this.translateService.instant('unit_type.label')}: ${data.unit.type.name}\n`;
        text += `${this.translateService.instant('element_type.label')}: ${data.face.type_element}\n`;
        text += `${this.translateService.instant('city.label')}: ${data.unit.city.name}\n`;

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public onlineProgrammatic(data: SmartPlayerLicence): boolean {
        let test = true;

        this.dataSource.forEach((item, index) => {
            if (index === 0 && item.id === data.id) {
                test = false;
            }
        });

        return test;
    }

    public onlineProgrammaticI(data: SmartPlayerLicence): boolean {
        let test = true;

        this.dataSource.forEach((item, index) => {
            if (index === 2 && item.id === data.id) {
                test = false;
            }
        });

        return test;
    }

    public getPercentage(data: SmartPlayerLicence): { total: number; downloaded: number; percentage: number } {
        const licenceArts = this.arts.get(data.id) || [];

        const total = licenceArts.length;
        const downloaded = licenceArts.filter((art) => art.downloaded_at !== null).length;
        const percentage = total === 0 ? 0 : Math.round((downloaded / total) * 100);

        return { total, downloaded, percentage };
    }

    public getRandomNumber(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    public rebuildPlaylist(data: SmartPlayerLicence): void {
        this.invianConfirmation
            .delete({
                title: 'playlist.rebuild',
                template: [
                    { label: 'span', text: 'playlist.rebuild_message' },
                    { label: 'strong', text: 'discard_changes.warning' },
                ],
                icon: { show: true, name: 'mat_outline:restart_alt', color: 'warn' },
                actions: {
                    confirm: { show: true, label: 'rebuild.label', color: 'warn' },
                    cancel: { show: true, label: 'cancel.label' },
                },
                dismissible: true,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result !== 'confirmed') return;

                this.licencesLoading.add(data.id);

                const params = {
                    units_faces_id: data.face.id,
                    start_date: Dates.format(new Date(), DateFormat.DATE_01),
                    end_date: Dates.format(new Date(), DateFormat.DATE_01),
                };
                this.playListService.updatePlaylist<string>(params).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);
                        this.licencesLoading.delete(data.id);
                    },
                    error: () => {
                        this.licencesLoading.delete(data.id);
                    },
                });
            });
    }

    public openLastIncidencesDialog(data: SmartPlayerLicence): void {
        this.matDialog.open(LastIncidencesDialogComponent, {
            data: {
                unit_id: data.unit.id,
                unit_name: data.unit.name,
                face_id: data.face.id,
                face_type_name: data.face.type.name,
            },
            width: '95%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public getPaginatedDataSource(data: SmartPlayerLicence[]): void {
        if (data.length === 0) return;

        this.getPlaylistArts();

        this.getTags();

        this.getUnitDevices();
    }

    /**
     * Get status based on downloaded_at and is_active
     * @param last_checked_at Date last checked
     * @param is_active Active status
     * @returns 'undefined' | 'active' | 'inactive'
     */
    public getStatus(last_checked_at: string | Date | null): 'undefined' | 'inactive' | 'active' {
        if (!last_checked_at) {
            return 'undefined';
        }

        const lastDownload = new Date(last_checked_at).getTime();
        const currentDate = Date.now();
        const diffInMinutes = differenceInMinutes(currentDate, lastDownload);

        if (diffInMinutes > 60) {
            return 'inactive';
        } else {
            return 'active';
        }
    }

    public viewArts(data: SmartPlayerLicence): void {
        this.matDialog.open(ArtsDialogComponent, {
            data: {
                unit: data.unit,
                face: data.face,
                arts: cloneDeep(this.arts.get(data.id) ?? []),
            },
            width: '100%',
            maxWidth: '1100px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }
}
