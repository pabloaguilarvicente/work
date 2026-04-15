/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, FileTypes, typeVideo } from '@invian/components/media-files/media-files.models';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianSelectorWithPreviewComponent } from '@invian/components/selector-with-preview/selector-with-preview.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { CampaignArtsUploadingService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaign-arts-uploading.service';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import { EditSimpleArtDialogComponent } from '@shared/components/dialogs/edit-simple-art-dialog/edit-simple-art-dialog.component';
import {
    UploadArtDialogComponent,
    UploadArtDialogData,
    UploadArtDialogResponse,
} from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, groupBy, isArray, isNil, isNull, set } from 'lodash-es';
import { Observable, map as rxjsmap, Subject, Subscription, take, takeUntil } from 'rxjs';

interface PreviewSelectorConfig {
    previewConfig: PrevizualitationConfig;
    serviceParams: ServiceParams;
}

@Component({
    selector: 'campaigns-arts',
    templateUrl: './arts.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        NgTemplateOutlet,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        TranslateModule,
        InvianSelectorWithPreviewComponent,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianMediaFilesComponent,
        InvianFileSizesPipe,
        InvianTableComponent,
    ],
})
export class ArtsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy = new Subject<void>();
    private params: QueryParams = {};

    public campaign: Campaign | null = null;
    public campaignSettings!: CampaignSettings;
    public dataSource: CampaignArt[] = [];
    public fileTypes: typeof FileTypes = FileTypes;
    public filteredDatasource: CampaignArt[] = [];
    public loading = false;
    public loadingDistribution = false;
    public skeleton = new Array(8).fill(0);
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public viewMode: 'grid' | 'list' = 'grid';
    public readonly origins = Origin;

    public columns: Columns[] = [
        {
            header: { key: 'art.path', label: 'art.label' },
            cell: 'art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'art.type', label: 'type.label' },
            cell: 'art.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'art.size', label: 'size.label' },
            cell: 'art.size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'art.duration', label: 'duration.label' },
            cell: 'art.duration',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'art.origin', label: 'origin.label' },
            cell: 'art.origin',
            type: 'template',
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

    public artSelectorConfig: PreviewSelectorConfig = {
        previewConfig: {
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
            disabled: (data: any) => this.computeDisabledReason(data) !== undefined,
            tooltip: (data: any) => this.computeDisabledReason(data) ?? '',
        },
        serviceParams: {
            route: 'arts',
            params: {
                fields: ['id', 'path', 'name', 'type', 'size', 'duration', 'media_id', 'origin', 'campaign.origin'],
                contains: { fields: ['name', 'media_id'] },
                sort: { created_at: SortDirection.DESC },
            },
        },
    };

    private computeDisabledReason(data: any): string | undefined {
        // El arte ya está asignado a la campaña.
        if (this.dataSource.some((art) => art.art.id === data.id)) {
            return 'art.selected';
        }

        // La campaña es de origen Magnite.
        if (this.campaign?.origin === Origin.MAGNITE) {
            // Solo se permiten artes de tipo video.
            if (data.type !== FileTypes.video) {
                return 'art.only_video';
            }

            // Solo se permiten artes de origen Invian.
            if (data.origin !== Origin.INVIAN) {
                return 'art.not_from_invian';
            }

            return undefined;
        }

        // El origen del arte es diferente al de la campaña.
        if (this.campaign?.origin !== data.origin) {
            return 'art.different_origin';
        }

        // El arte es de un origen programático y ya está asignado a otra campaña.
        if (data.origin !== Origin.INVIAN && data.campaign !== null) {
            return 'art.with_campaign';
        }

        // El arte es un carrusel o secuencia y no tiene duración.
        if ((data.type === 'carousel' || data.type === 'sequence') && data.duration === 0) {
            return 'art.without_duration';
        }

        return undefined;
    }

    /**
     * Map that store the face distribution. Used to avoid error when deleting faces with arts assigned
     * key: number - The campaign face id
     */
    protected faceDistribution = new Map<number, CampaignFaceArtDates[]>();

    public undeletableArts = new Set<number>();

    private fileUploadingSubscription?: Subscription;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        public pageSizeService: PageSizeService,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private campaignService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignDistributionService: CampaignsDistributionService,
        private campaignArtsUploadingService: CampaignArtsUploadingService,
        private artsService: ArtsService,
        public stepperService: StepperService
    ) {}

    ngOnInit(): void {
        this.listenCampaignSettings();
        this.listenCampaign();
        this.fetchDistribution();
    }

    ngOnDestroy(): void {
        this.finishListenerUpload();

        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private listenCampaignSettings(): void {
        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });
    }

    private listenCampaign(): void {
        this.campaignService.campaignValue$.pipe(take(1)).subscribe((campaign) => {
            this.campaign = campaign;

            if (!campaign) return;

            this.params = set(this.params, 'campaigns', campaign.id);

            switch (this.campaignSettings.mode) {
                case 'update':
                    this.getArts();
                    break;
                case 'create':
                    this.dataSource = [];
                    this.loading = false;
                    break;
            }
        });
    }

    private fetchDistribution(): void {
        this.campaignDistributionService.distribution.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.loadingDistribution = true;

            if (!isNull(value)) {
                this.faceDistribution = value;

                this.undeletableArts = new Set<number>(
                    Array.from(this.faceDistribution.values())
                        .flat()
                        .map((art) => art.campaign.art.id)
                );

                this.loadingDistribution = false;
                return;
            }

            if (this.campaignSettings.mode === 'create') {
                this.campaignDistributionService.distribution = new Map();
                return;
            }

            this.getDistribution$().subscribe((distribution) => {
                this.campaignDistributionService.distribution = distribution;
            });
        });
    }

    /**
     * Used to avoid deleting faces with arts assigned
     * @returns : Observable<Map<number, CampaignFaceArtDates[]> - The distribution of the faces
     */
    private getDistribution$(): Observable<Map<number, CampaignFaceArtDates[]>> {
        return this.campaignDistributionService
            .getAll({
                campaigns: this.campaign!.id,
                fields: [
                    'id',
                    'campaign.art',
                    'campaign.face',
                    'sale_value',
                    'date',
                    'art',
                    'duration',
                    'with_schedule',
                    'with_reproductions',
                ],
                sort: {
                    id: SortDirection.ASC,
                },
                paginate: false,
            })
            .pipe(
                rxjsmap((response) => {
                    const faceDistribution = new Map<number, CampaignFaceArtDates[]>();
                    const campaignFaceArtsDatesGrouped = groupBy(response.data, 'campaign.face.id');

                    Object.entries(campaignFaceArtsDatesGrouped).forEach((entries) => {
                        const [key, value] = entries;
                        faceDistribution.set(Number(key), value as any);
                    });
                    return faceDistribution;
                })
            );
    }

    private finishListenerUpload(): void {
        if (
            this.campaignArtsUploadingService.listenerUpload.subscription &&
            !this.campaignArtsUploadingService.listenerUpload.waitingForUpload
        ) {
            this.campaignArtsUploadingService.listenerUpload.subscription.unsubscribe();
        }

        this.campaignArtsUploadingService.listenerUpload.isDestroyed = true;

        this.fileUploadingSubscription?.unsubscribe();
        this.fileUploadingSubscription = undefined;
    }

    private art2String(obj: Art): string {
        let texto = '';
        if (!this.campaign) return '';
        texto += `${this.translateService.instant('campaign.label')}: ${this.campaign.name}\n`;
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

    private getArts(): void {
        this.loading = true;

        this.params = {
            ...this.params,
            fields: ['id', 'art', 'created_at'],
            sort: { [this.sort.active]: this.sort.direction },
            paginate: false,
        };

        this.campaignsArtsService.get(this.params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.onPageChange();
                this.loading = false;

                this.campaignService.setCampaignSettingsByKey('fullfilled.arts', response.data.length);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * This function is a subscription to the upload finished observable.
     * When files are uploaded, it will group them by parent art and add them to the campaign.
     * If the parent art does not exist, it will add the uploaded art to the campaign as a simple art.
     * When all arts are added to the campaign, it will assign the composite art to the campaign and refresh the arts list.
     */
    private handleFileUploadCompletion(): void {
        if (this.fileUploadingSubscription) return;

        this.fileUploadingSubscription = this.campaignArtsUploadingService
            .handleFileUploadCompletion(this.dataSource)
            .subscribe({
                next: (artsAssigned) => {
                    if (isNull(artsAssigned)) {
                        this.loading = false;
                        return;
                    }

                    this.invianMessages.success('saved_changes.label');

                    if (this.filteredDatasource.length + artsAssigned <= this.matPaginator.pageSize) {
                        this.skeleton = new Array(this.filteredDatasource.length + artsAssigned).fill(1);
                    }

                    this.getArts();

                    this.fileUploadingSubscription?.unsubscribe();
                    this.fileUploadingSubscription = undefined;
                },
                error: (error: HttpErrorResponse) => {
                    this.invianMessages.error(error.error?.message || error.message);
                    this.loading = false;
                    this.fileUploadingSubscription?.unsubscribe();
                    this.fileUploadingSubscription = undefined;
                },
            });
    }

    private openDialogToAssignArtsWithoutCertifications(arts_id: number[], campaigns_id: number): void {
        this.matDialog
            .open(FuseConfirmationDialogComponent, {
                autoFocus: false,
                disableClose: false,
                data: {
                    title: 'campaigns.with_conflicts.title',
                    template: [
                        {
                            label: 'span',
                            text: 'campaigns.with_conflicts.message',
                        },
                        {
                            label: 'span',
                            text: '',
                        },
                    ],
                    icon: {
                        show: true,
                        name: 'heroicons_outline:exclamation-triangle',
                        color: 'warning',
                    },
                    actions: {
                        confirm: { show: true, label: 'yes.label', color: 'primary' },
                        cancel: { show: true, label: 'no.label' },
                    },
                },
                panelClass: 'fuse-confirmation-dialog-panel',
            })
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (response === 'confirmed') {
                        this.campaignsArtsService
                            .create(
                                arts_id.map((art) => ({
                                    arts_id: art,
                                    campaigns_id,
                                    generate_dates: true,
                                    verify_campaigns_dates_conflict: false,
                                    assign_faces: false,
                                }))
                            )
                            .subscribe({
                                next: (response) => {
                                    this.invianMessages.success(response.message);

                                    if (this.filteredDatasource.length + arts_id.length <= this.matPaginator.pageSize) {
                                        this.skeleton = new Array(this.filteredDatasource.length + arts_id.length).fill(
                                            0
                                        );
                                    } else {
                                        this.skeleton = new Array(this.matPaginator.pageSize).fill(0);
                                    }

                                    this.getArts();

                                    this.campaignsArtsService.onCreateArt = [response.data];
                                },
                            });
                    }
                },
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSelectedChange(event: any | any[]): void {
        if ((isArray(event) && event.length === 0) || isNil(event) || !this.campaign) return;

        const selectedArts = isArray(event) ? event : [event];
        this.loading = true;
        this.campaignsArtsService
            .create(
                selectedArts.map((art) => ({
                    arts_id: art.id,
                    campaigns_id: this.campaign!.id,
                    generate_dates: true,
                }))
            )
            .subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.loading = false;
                    if (this.filteredDatasource.length + selectedArts.length <= this.matPaginator.pageSize) {
                        this.skeleton = new Array(this.filteredDatasource.length + selectedArts.length).fill(0);
                    } else {
                        this.skeleton = new Array(this.matPaginator.pageSize).fill(0);
                    }

                    this.campaignsArtsService.onCreateArt = [response.data];

                    this.getArts();
                },
                error: (error: HttpErrorResponse) => {
                    this.loading = false;
                    if (error.error?.code === 400) {
                        this.openDialogToAssignArtsWithoutCertifications(
                            selectedArts.map((art) => art.id),
                            this.campaign!.id
                        );
                    }
                },
            });
    }

    public openDialogToAddArt(parentArt?: CampaignArt): void {
        if (!this.campaign) return;

        const campaignOrigin = this.campaign.origin;

        if (!campaignOrigin) return;

        const allowedOrigins: Origin[] = [Origin.INVIAN, Origin.MAGNITE];

        if (!allowedOrigins.includes(campaignOrigin)) return;

        const isMagniteCampaign = campaignOrigin === Origin.MAGNITE;

        const data: UploadArtDialogData = {};

        if (
            !isMagniteCampaign &&
            parentArt &&
            (parentArt.art.type.toString() === FileTypes.sequence.toString() ||
                parentArt.art.type.toString() === FileTypes.carousel.toString())
        ) {
            data['addMoreArtsTo'] = {
                id: parentArt.art.id,
                name: parentArt.art.name,
                description: parentArt.art.description,
                type: parentArt.art.type.toString() as 'sequence' | 'carousel',
            };
        }

        const dataServiceParams = cloneDeep(this.artSelectorConfig.serviceParams);
        set(dataServiceParams, 'params.types', [FileTypes.html, FileTypes.image, FileTypes.video]);

        data['existingArts'] = {
            show: true,
            previewConfig: this.artSelectorConfig.previewConfig,
            serviceParams: dataServiceParams,
        };

        if (isMagniteCampaign) {
            data['type'] = 'simple';
            data['allowedFileTypes'] = [...typeVideo];
            data['allowMultipleWhenTypeIsSimple'] = true;
        }

        this.matDialog
            .open(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: data,
            })
            .afterClosed()
            .subscribe((response: UploadArtDialogResponse | undefined) => {
                if (!this.campaign?.id || !response) return;

                this.campaignArtsUploadingService
                    .handleUploadingResponse(response, this.campaign.id, this.dataSource, parentArt)
                    .subscribe({
                        next: () => {
                            this.handleFileUploadCompletion();
                        },
                        error: (error: HttpErrorResponse) => {
                            this.invianMessages.error(error.error?.message || error.message);
                        },
                    });
            });
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
        this.getArts();
    }

    public onPageChange(): void {
        const pageSize = this.pageSizeService.getPageSizeValue() ?? this.matPaginator.pageSize;
        this.filteredDatasource = this.dataSource.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );
    }

    public editSimpleArt(art: CampaignArt): void {
        this.matDialog
            .open(EditSimpleArtDialogComponent, {
                data: {
                    name: art.art.name,
                    duration: art.art.duration,
                    path: art.art.path,
                    size: art.art.size,
                    type: art.art.type,
                    media_id: art.art.media_id,
                    editMode: 'partial',
                },
                width: '100%',
                maxWidth: '800px',
                autoFocus: false,
                disableClose: true,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) return;

                this.artsService.updateArt(art.art.id, response).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);

                        this.getArts();
                    },
                });
            });
    }

    public openGroupedArts(art: CampaignArt): void {
        if (art.art.type !== FileTypes.sequence && art.art.type !== FileTypes.carousel) return;
        this.matDialog
            .open(ArtTypesDialogComponent, {
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                data: {
                    art: art.art,
                    editable: this.campaignSettings.editable['arts'],
                    type: 'art',
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;
                this.getArts();
            });
    }

    public copyToClipboard(data: Art): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public deleteArtFromCampaign(art: CampaignArt): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (response === 'confirmed') {
                        this.campaignsArtsService.delete(art.id).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response.message);

                                if (this.filteredDatasource.length - 1 >= 0) {
                                    this.skeleton = new Array(this.filteredDatasource.length - 1).fill(0);
                                }

                                this.getArts();

                                this.campaignsArtsService.onDeleteArt = [art.art.id];
                            },
                        });
                    }
                },
            });
    }

    public download(row: CampaignArt): void {
        if (!row?.art?.path) return;

        let path = row.art.path;

        if (row.art.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art.name);
    }
}
