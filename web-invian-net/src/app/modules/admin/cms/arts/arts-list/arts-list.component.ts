/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, LowerCasePipe, NgClass, NgTemplateOutlet, UpperCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy, signal, ViewChild } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { AssignToCampaignDialogComponent } from '@modules/admin/cms/arts/arts-list/assign-to-campaign/assign-to-campaign.component';
import { CampaignsDialogComponent } from '@modules/admin/cms/arts/arts-list/campaigns-dialog/campaigns-dialog.component';
import { Art, ChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import { EditSimpleArtDialogComponent } from '@shared/components/dialogs/edit-simple-art-dialog/edit-simple-art-dialog.component';
import {
    UploadArtDialogComponent,
    UploadArtDialogData,
    UploadArtDialogResponse,
} from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { Person } from '@shared/models/person.model';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ServiceId } from '@shared/models/services.model';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import { integrationsThirdPartyData, Origin } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { assign, cloneDeep, concat, set } from 'lodash-es';
import { Observable, Subject, takeUntil } from 'rxjs';

interface Filters {
    ranges?: DateRange<string>;
    types?: string;
    assigned?: boolean;
    origins?: string[];
}

@Component({
    selector: 'app-arts-list',
    templateUrl: './arts-list.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        RouterLink,
        LowerCasePipe,
        UpperCasePipe,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatCheckboxModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        MatBadgeModule,
        MatPaginatorModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianDurationPipe,
        InvianFileSizesPipe,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class ArtsListComponent implements AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';
    private onDestroy = new Subject<void>();
    private filtersSelected: Filters = {};
    private persons: Person[] = [];

    public dataSource: Art[] = [];
    public loading = signal<boolean>(false);
    public resultsLength!: number;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public selectedArts: Map<number, Art> | null = null;
    public viewMode: 'grid' | 'list' = 'grid';
    public rowsBeingDeleted = new Set<number>();
    public readonly origins = Origin;

    public columns: Columns[] = [
        {
            header: { key: 'path', label: 'art.label' },
            cell: 'path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'media_id', label: 'code.label' },
            cell: 'media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        // {
        //     header: { key: 'description', label: 'description.label' },
        //     cell: 'description',
        //     type: 'text',
        //     sortable: true,
        //     hide: { label: 'description.label', visible: true },
        // },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'campaign.name', label: 'campaigns.last_campaign' },
            cell: 'campaign.name',
            type: 'template',
            sortable: true,
            hide: { label: 'campaigns.last_campaign', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'template',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'created_by', label: 'created_updated_by.label' },
            cell: 'created_by',
            type: 'avatars',
            sortable: true,
            hide: { label: 'created_updated_by.label', visible: false },
            settings: {
                avatars: (row) => {
                    const users = [];

                    if (row.created_by) {
                        const user = this.persons.find((value) => value.user.id === row.created_by);
                        if (user) {
                            users.push({
                                id: user?.id,
                                name: user?.name,
                                lastname: user?.lastname,
                                avatar_url:
                                    user?.avatar_url === 'invian-sources/images/profile.png'
                                        ? undefined
                                        : (user?.avatar_url ?? undefined),
                            });
                        }
                    } else {
                        users.push({
                            id: 0,
                            name: 'Invian',
                        });
                    }

                    if (row.updated_by) {
                        const user = this.persons.find((value) => value.user.id === row.updated_by);
                        if (user) {
                            users.push({
                                id: user?.id,
                                name: user?.name,
                                lastname: user?.lastname,
                                avatar_url:
                                    user?.avatar_url === 'invian-sources/images/profile.png'
                                        ? undefined
                                        : (user?.avatar_url ?? undefined),
                            });
                        }
                    }

                    return users;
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
            header: { key: 'updated_at', label: 'update_date.label' },
            cell: 'updated_at',
            type: 'date',
            sortable: true,
            hide: { label: 'update_date.label', visible: false },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public filterColumns: FilterColumns[] = [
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
        {
            type: 'fast',
            filter: 'types',
            label: 'type.label',
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            cleanable: true,
            dataSource: [
                {
                    key: 'image',
                    name: 'image.label',
                },
                {
                    key: 'video',
                    name: 'video.label',
                },
                {
                    key: 'html',
                    name: 'html.label',
                },
                {
                    key: 'carousel',
                    name: 'carousel.label',
                },
                {
                    key: 'sequence',
                    name: 'sequence.label',
                },
            ],
        },

        {
            type: 'fast',
            filter: 'assigned',
            label: 'state.label',
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            cleanable: true,
            dataSource: [
                {
                    key: false,
                    name: 'pending.label',
                },
                {
                    key: true,
                    name: 'assigned.label',
                },
            ],
        },
    ];

    private serviceParamsSelector: ServiceParams = {
        route: 'arts',
        params: {
            fields: ['id', 'path', 'name', 'type', 'size', 'duration', 'media_id', 'origin'],
            contains: { fields: ['name'] },
            sort: { [this.sort.active || 'created_at']: this.sort.direction || SortDirection.DESC },
            types: [FileTypes.html, FileTypes.image, FileTypes.video],
        },
    };

    private previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'id',
            path: 'path',
            type: 'type',
            alt: (data: any) => data.name,
            artServiceType: 'art',
        },
        sortConfig: [
            {
                key: 'duration',
                label: 'duration.label',
            },
            {
                key: 'name',
                label: 'name.label',
            },
            {
                key: 'type',
                label: 'type.label',
            },
            {
                key: 'media_id',
                label: 'code.label',
            },
        ],
        disabled: (data: any) => {
            return this.dataSource.some((art) => art.id === data.id);
        },
        tooltip: (data: any) => {
            return this.dataSource.some((art) => art.id === data.id) ? 'art.selected' : '';
        },
    };

    /**
     * constructor
     */
    constructor(
        public router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private invianFiltersService: InvianFiltersService,
        private invianUploadingService: InvianUploadingService,
        public pageSizeService: PageSizeService,
        private profileService: ProfileService,
        private artsService: ArtsService,
        private integrationsService: IntegrationsService,
        private personService: PersonService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.uploadingObserver();
        this.getOrigins();
        this.getArts();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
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

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
        this.viewMode = savedFilters.viewMode ?? this.viewMode;
    }

    private uploadingObserver(): void {
        this.invianUploadingService.uploadFinished$.pipe(takeUntil(this.onDestroy)).subscribe((uploadedFiles) => {
            if (!uploadedFiles) return;
            if (uploadedFiles.id !== this.router.routerState.snapshot.url) return;

            const values: Art[] = [];
            let parentArtId: number | null = null;

            uploadedFiles.filesUpload.forEach((uploadedFile) => {
                if (!uploadedFile.response || !uploadedFile.meta?.['parentArtId']) return;

                values.push(uploadedFile.response.data);
                parentArtId = uploadedFile.meta['parentArtId'] as number;
            });

            if (values.length === 0 || !parentArtId) return;

            const requests$: Observable<ResponseI<ChildrenArt>>[] = [];

            values.forEach((art) => {
                const body = {
                    parent_arts_id: parentArtId!,
                    arts_id: art.id,
                };

                requests$.push(this.artsService.groupArts(body));
            });

            sendObservablesInSequence(requests$).subscribe({
                next: () => {
                    this.getArts();
                },
                error: () => {
                    this.loading.set(false);
                },
            });
        });
    }

    private art2String(obj: Art): string {
        let texto = '';

        texto += `${this.translateService.instant('art.label')}: ${obj.name}\n`;

        if (obj.media_id) {
            texto += `${this.translateService.instant('code.label')}: ${obj.media_id}\n`;
        }

        if (obj.type) {
            texto += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
                obj.type + '.label'
            )}\n`;
        }

        if (obj.path) {
            texto += `URL: ${BaseUrl.format(obj.path)}\n`;
        }

        if (obj.size) {
            texto += `${this.translateService.instant('size.label')}: ${Files.transformSize(obj.size)}\n`;
        }

        if (obj.duration && (obj.type === 'video' || obj.type === 'carousel' || obj.type === 'sequence')) {
            texto += `${this.translateService.instant('duration.label')}: ${Duration.convertSecondsToReadableTime(
                obj.duration
            )}\n`;
        }

        return texto;
    }

    /**
     * Get origins of the arts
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
            third_parties: [
                IntegrationId.SPOTCHART,
                IntegrationId.FOURYOUSEE,
                IntegrationId.HIVESTACK,
                IntegrationId.PLACE_EXCHANGE,
                IntegrationId.MAGNITE,
                IntegrationId.OUTCON,
                IntegrationId.ADMOOH,
                IntegrationId.ADSMOVIL_OOH,
                IntegrationId.LATIN_AD,
                IntegrationId.BEEYOND,
                IntegrationId.VIOOH,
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

    private getArts(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.set(true);

        this.artsService.getArts(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading.set(false);

                if (this.columns.find((column) => column.header.key === 'created_by')?.hide?.visible) {
                    this.getPersons();
                }
            },
            error: () => {
                this.loading.set(false);
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams: QueryParams = {
            fields: [
                'id',
                'name',
                'description',
                'media_id',
                'path',
                'size',
                'duration',
                'type',
                'origin',
                'campaigns',
                'campaign.name',
                'campaign.origin',
                'advertiser.name',
                'created_at',
                'created_by',
                'updated_at',
                'updated_by',
            ],
            contains: {
                fields: ['media_id', 'name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const value = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('filtersSelected', this.filtersSelected);

        return value;
    }

    private getPersons(): void {
        const users = new Set<number>();

        this.dataSource.forEach((art) => {
            if (art.created_by) {
                if (!this.persons.find((person) => person.user.id === art.created_by)) {
                    users.add(art.created_by);
                }
            }
            if (art.updated_by) {
                if (!this.persons.find((person) => person.user.id === art.updated_by)) {
                    users.add(art.updated_by);
                }
            }
        });

        if (users.size === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: Array.from(users),
        };

        this.personService.getPersons(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.persons = concat(response.data, this.persons);
                }
            },
        });
    }

    private updateArt(id: number, data: Partial<Art>): void {
        this.artsService.updateArt(id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getArts();
            },
        });
    }

    private updateUploadArt(media_id: string, data: any): void {
        const formData = new FormData();

        formData.append('file', data.file);
        formData.append('name', data.name);
        formData.append('duration', data.duration.toString());
        formData.append('media_id', media_id ?? '');

        this.artsService.updateUploadArt<Art>(formData).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getArts();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get areSelectedArtsFromSameOrigin(): boolean {
        if (!this.selectedArts || this.selectedArts.size === 0) return false;

        const origins = new Set<string>();

        this.selectedArts.forEach((art) => {
            if (art.origin) {
                origins.add(art.origin);
            }
        });

        return origins.size === 1;
    }

    public addMoreArts(row: any): void {
        this.matDialog
            .open<UploadArtDialogComponent, UploadArtDialogData>(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: {
                    addMoreArtsTo: {
                        id: row.id,
                        name: row.name,
                        description: row.description,
                        type: row.type,
                    },
                    // existingArts: {
                    //     show: true,
                    //     serviceParams: this.serviceParamsSelector,
                    //     previewConfig: this.previzualitationConfig,
                    // },
                },
            })
            .afterClosed()
            .subscribe((response: UploadArtDialogResponse) => {
                if (!response) return;
                const formDatas: FormData[] = [];
                response.arts.forEach((each: any) => {
                    each.disable();

                    const art = each.value;
                    const formData = new FormData();

                    formData.append('file', art.file);
                    formData.append('name', art.name || Files.getFilename(art.file.name));
                    formData.append('duration', art.duration.toString());

                    formDatas.push(formData);
                });

                this.invianUploadingService.uploadFilesNext = {
                    route: '/arts',
                    formData: formDatas,
                    meta: {
                        parentArtId: row.id,
                    },
                };
            });
    }

    public copyToClipboard(row: Art): void {
        if (!row) return;
        const texto = this.art2String(row);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public download(row: Art): void {
        if (!row.path) return;

        let path = row.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path!), row.name);
    }

    public getSearch(search: string | null): void {
        this.search = search;
        this.getArts(true);
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getArts(true);
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;

        if (this.columns.find((column) => column.header.key === 'created_by')?.hide?.visible) {
            this.getPersons();
        }
    }

    public getSelection(value: Filters): void {
        assign(this.filtersSelected, value);
        this.getArts(true);
    }

    /**
     * On Range Dates Change
     * @param value
     */
    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.filtersSelected, 'ranges', undefined);
        } else {
            const ranges = {
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            };

            set(this.filtersSelected, 'ranges', ranges);
        }

        this.getArts(true);
    }

    public goToDetails(data: Art): void {
        if (data.type === FileTypes.carousel || data.type === FileTypes.sequence) {
            this.matDialog
                .open(ArtTypesDialogComponent, {
                    maxWidth: '900px',
                    width: '100%',
                    maxHeight: '90vh',
                    data: {
                        art: data,
                        editable: true,
                        type: 'art',
                    },
                    autoFocus: false,
                })
                .afterClosed()
                .subscribe((response) => {
                    if (!response) return;
                    this.getArts();
                });
        } else {
            this.matDialog
                .open(EditSimpleArtDialogComponent, {
                    data: {
                        name: data.name,
                        description: data.description,
                        duration: data.duration,
                        path: data.path,
                        size: data.size,
                        type: data.type,
                        media_id: data.media_id,
                        editMode:
                            !data.path || data.path.includes('viia-manager/no_image/no_image.png') || !data.campaign
                                ? 'total'
                                : 'partial',
                    },
                    width: '100%',
                    maxWidth: '800px',
                    autoFocus: false,
                    disableClose: true,
                })
                .afterClosed()
                .subscribe((response) => {
                    if (!response) return;

                    if (response.file) {
                        this.updateUploadArt(data.media_id!, response);
                    } else {
                        this.updateArt(data.id, response);
                    }
                });
            return;
        }
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getArts();
    }

    public onSelectArt(data: Art): void {
        if (!this.selectedArts) {
            this.selectedArts = new Map<number, Art>();
        }

        if (this.selectedArts.has(data.id)) {
            this.selectedArts.delete(data.id);
        } else {
            this.selectedArts.set(data.id, data);
        }
    }

    public openDialogToAssignArtToCampaign(row?: Art): void {
        let data: any;

        if (row) {
            data = {
                art: row,
            };
        } else if (this.selectedArts && this.selectedArts.size > 0) {
            data = {
                arts: Array.from(this.selectedArts.values()),
            };
        }

        this.matDialog
            .open(AssignToCampaignDialogComponent, {
                width: '100%',
                maxWidth: '600px',
                autoFocus: false,
                data: data,
            })
            .afterClosed()
            .subscribe((response) => {
                if (response) {
                    this.getArts();
                }
            });
    }

    public openDialogToViewCampaigns(row: Art): void {
        this.matDialog.open(CampaignsDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            autoFocus: false,
            data: {
                title: row.name,
                artId: row.id,
            },
        });
    }

    public toggleSelectionOption(): void {
        const currentColumns = this.columns;

        if (!this.selectedArts) {
            currentColumns.unshift({
                header: { key: 'select', label: '' },
                cell: 'select',
                type: 'template',
                sortable: false,
                hide: { label: 'name.label', visible: true },
            });
            this.selectedArts = new Map<number, Art>();
        } else {
            currentColumns.shift();
            this.selectedArts = null;
        }

        this.columns = cloneDeep(currentColumns);
    }

    /**
     * Change view mode
     * @param mode :  Grid Mode, List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) {
            return;
        }

        this.invianFiltersService.set('viewMode', mode);
        this.viewMode = mode;
    }

    public openDialogToDelete(row: Art): void {
        if ((row.campaigns && row.campaigns > 0) || row.origin !== Origin.INVIAN) return;

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response !== 'confirmed') return;

                this.rowsBeingDeleted.add(row.id);

                this.artsService.deleteFileArt(row.id).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);
                        this.rowsBeingDeleted.delete(row.id);
                        this.getArts();
                    },
                    error: () => {
                        this.rowsBeingDeleted.delete(row.id);
                    },
                });
            });
    }
}
