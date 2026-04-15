/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Columns } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/smart_player/settings/licences/licences.service';
import { SchedulesDialogComponent } from '@modules/admin/apps/smart_player/status/status-list/dialogs/schedules-dialog/schedules-dialog.component';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { AvailabilityService } from '@modules/admin/cms/availability/availability.service';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { SyncHoursDialogComponent } from '@modules/admin/cms/playlist/dialogs/sync-hours-dialog/sync-hours-dialog.component';
import { ViewArtsReproductionsDialogComponent } from '@modules/admin/cms/playlist/dialogs/view-arts-reproductions/view-arts-reproductions.component';
import { ViewArtsDialogComponent } from '@modules/admin/cms/playlist/dialogs/view-arts/view-arts.component';
import { PlaylistListComponent } from '@modules/admin/cms/playlist/playlist-list/playlist-list.component';
import {
    ArtPlaylist,
    CampaignPlaylist,
    HOURS_LIST,
    Playlist,
    PlaylogFillrate,
    ProgrammaticEfficiency,
    UpdateDate,
} from '@modules/admin/cms/playlist/playlist.model';
import { PlaylistService } from '@modules/admin/cms/playlist/playlist.service';
import { PlaylogListComponent } from '@modules/admin/cms/playlist/playlog-list/playlog-list.component';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { BasicSelector } from '@shared/models/simple.model';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import { integrationsThirdPartyData, Origin } from '@shared/services/integrations/third-party/third-party.model';
import { ProfileService } from '@shared/services/profile.service';
import { addDays, isFuture, isPast, isToday } from 'date-fns';
import { chunk, cloneDeep, map, padStart, set, union } from 'lodash-es';
import { catchError, concat, concatMap, finalize, interval, Observable, Subject, takeUntil, tap, timer } from 'rxjs';

interface Filters {
    hours?: string[] | null;
    exhibition?: string | null;
    programming?: string | null;
    fileType?: FileTypes[] | null;
    origin?: string[] | null;
    monetization?: string[] | null;
    distribution_type?: string | null;
}

interface ArtData {
    art_id: number;
    distribution_type: string | null;
    campaign_id: number | null;
}

interface Arts {
    playlist: ArtData[];
    playlog: ArtData[];
}

interface ExportMetadata {
    date?: string;
    unit?: any;
}

@Component({
    selector: 'app-playlist',
    templateUrl: './playlist.component.html',
    styleUrls: ['./playlist.component.scss'],
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatButtonToggleModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatExpansionModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianDatesPipe,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianExportComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianHideOptionComponent,
        InvianCallbackPipe,
        InvianNumbersPipe,
        FuseAlertComponent,
        PlaylistListComponent,
        PlaylogListComponent,
    ],
})
export class PlaylistComponent implements OnInit, OnDestroy {
    private stopValidatePlaylistInterval = new Subject<void>();

    public queryFormGroup: FormGroup;
    public filterFormGroup: FormGroup;
    public filterForm: Filters = {};

    public maxDate = addDays(new Date(), 15); // Max date in 15 days
    public playlist: Playlist[] = [];
    public playlog: Playlist[] = [];
    public search: string | null = null;
    public loading = {
        playlist: false,
        licence: false,
        arts: false,
        rebuildPlaylist: false,
        availability: false,
        campaigns: false,
    };
    public selectedTabOption = 0;
    public isPlaylistAutogenerated = false;
    public licence: SmartPlayerLicence | null = null;
    public occupationPercentage: number | null = null;
    public occupationSeconds: { occupied: number; total: number } | null = null;
    readonly panelOpenState = signal(false);

    public syncedHours: string[] = [];
    public failedHours: string[] = [];
    public scheduleHours: Set<string> | null = null;

    private readonly daysDictionary: Record<number, string> = {
        0: 'sunday',
        1: 'monday',
        2: 'tuesday',
        3: 'wednesday',
        4: 'thursday',
        5: 'friday',
        6: 'saturday',
    };

    private defaultColumns: Columns[] = [
        {
            header: { key: 'start_time', label: 'start.label' },
            cell: 'start_time',
            type: 'template',
            sortable: true,
            hide: { label: 'start.label', visible: true },
        },
        {
            header: { key: 'art_path', label: 'art.label' },
            cell: 'art_path',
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
            header: { key: 'art_name', label: 'name.label' },
            cell: 'art_name',
            type: 'template',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'art_type', label: 'type.label' },
            cell: 'art_type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'auto_adjust', label: 'auto_adjust.label' },
            cell: 'auto_adjust',
            type: 'template',
            sortable: true,
            hide: { label: 'auto_adjust.label', visible: true },
        },
        {
            header: { key: 'distribution_type', label: 'distribution_type.label' },
            cell: 'distribution_type',
            type: 'template',
            sortable: true,
            hide: { label: 'distribution_type.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: false,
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
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'template',
            sortable: false,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'monetization', label: 'monetization.label' },
            cell: 'monetization',
            type: 'template',
            sortable: false,
            hide: { label: 'monetization.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'template',
            sortable: false,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public playlistColumns: Columns[] = cloneDeep(this.defaultColumns);

    public playlogColumns: Columns[] = cloneDeep(this.defaultColumns);

    public faceSelector: SelectorConfig = {
        fieldConfig: {
            value: 'face.id',
            labels: 'unit.name',
            captions: (row) => {
                const playlistSortType = this.translate.instant(
                    `${'playlist_sort_type.' + row?.playlist_sort_type + '.label'}`
                );
                return ` ${row.face?.type?.name} | ${row.unit?.city?.name} | ${playlistSortType}`;
            },
            settings: {
                showCaptionSelection: true,
            },
        },
        serviceParams: {
            route: 'smart_player/licences',
            params: {
                fields: ['id', 'unit', 'face', 'playlist_sort_type'],
                contains: { fields: ['unit.name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'hours',
            label: 'time_system.hours',
            cleanable: true,
            multiple: true,
            fieldConfig: {
                value: 'value',
                labels: 'label',
            },
            dataSource: HOURS_LIST,
        },
        {
            type: 'fast',
            filter: 'distribution_type',
            label: 'distribution_type.label',
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            cleanable: true,
            multiple: false,
            dataSource: [
                {
                    key: 'immutable',
                    name: 'distribution_types.immutable',
                },
                // TODO: Uncomment when editable is implemented
                // {
                //     key: 'editable',
                //     name: 'distribution_types.editable',
                // },
                {
                    key: 'deletable',
                    name: 'distribution_types.deletable',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'monetization',
            label: 'monetization.label',
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            cleanable: true,
            multiple: true,
            dataSource: [
                {
                    key: 'direct_sale',
                    name: 'direct_sale.label',
                },
                {
                    key: 'programmatic_sale',
                    name: 'programmatic_sale.label',
                },
                {
                    key: 'house_ads',
                    name: 'house_ads.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'origin',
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
            filter: 'fileType',
            label: 'file_type.label',
            cleanable: true,
            multiple: true,
            fieldConfig: {
                value: 'value',
                labels: 'label',
            },
            dataSource: [
                { value: FileTypes.image, label: FileTypes.image + '.label' },
                { value: FileTypes.video, label: FileTypes.video + '.label' },
                { value: FileTypes.html, label: FileTypes.html + '.label' },
            ],
        },
    ];

    public exhibitionSelectedConfig: SelectorConfig<BasicSelector> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            { value: 'exhibited', label: 'exhibiteds.label' },
            { value: 'not_exhibited', label: 'exhibiteds.no' },
            { value: 'future', label: 'scheduleds.label' },
        ],
    };

    public programmingSelectedConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
            captions: 'description',
        },
        dataSource: [
            { value: 'programmed', label: 'programmed.label', description: 'programmed.description' },
            { value: 'not_programmed', label: 'programmed.not.label', description: 'programmed.not.description' },
        ],
    };

    public summary: PlaylogFillrate = {
        total: 0,
        reproduced: 0,
        scheduled: 0,
        compliance_rate: 0,
    };

    public effiency: ProgrammaticEfficiency = {
        total: 0,
        programmatic: 0,
        not_programmatic: 0,
        compliance_rate: 0,
    };

    public summaryMonetization: BasicSelector<number>[] = [];

    public updateDate: UpdateDate = {
        playlist: null,
        playlog: null,
    };

    public arts: Arts = {
        playlist: [],
        playlog: [],
    };
    public artList = new Map<number, ArtPlaylist | null>();

    public mediaIdList = new Set<string>();

    public exportMetadata: ExportMetadata = {};

    public exportData: any = {
        playlist: [],
        playlog: [],
    };

    public campaigns = new Map<number, CampaignPlaylist | null>();

    private programmaticOriginList = [
        Origin.HIVESTACK,
        Origin.PLACE_EXCHANGE,
        Origin.MAGNITE,
        Origin.OUTCON,
        Origin.ADMOOH,
        Origin.ADSMOVIL_OOH,
        Origin.LATIN_AD,
        Origin.BEEYOND,
        Origin.VIOOH,
        Origin.VISTAR_MEDIA,
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        private activatedRoute: ActivatedRoute,
        private profileService: ProfileService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private playListService: PlaylistService,
        private artsService: ArtsService,
        private integrationsService: IntegrationsService,
        private licencesService: LicencesService,
        private campaignsService: CampaignsService,
        private availabilityService: AvailabilityService,
        private schedulesService: SchedulesService,
        private translate: TranslateService
    ) {
        this.queryFormGroup = new FormGroup({
            face_id: new FormControl<number | null>(null),
            date: new FormControl<Date | null>(null),
        });

        this.filterFormGroup = new FormGroup({
            hours: new FormControl<string[] | null>(null),
            exhibition: new FormControl<string | null>(null),
            programming: new FormControl<string | null>(null),
            fileType: new FormControl<FileTypes[] | null>(null),
            origin: new FormControl<string[] | null>(null),
            monetization: new FormControl<string[] | null>(null),
            distribution_type: new FormControl<string | null>(null),
        });
    }

    ngOnInit(): void {
        this.activatedRoute.queryParams.subscribe((params) => {
            if (params['face_id']) {
                this.queryFormGroup.get('face_id')?.setValue(parseInt(params['face_id']));
                this.getFaceHasLicence();
            }

            if (params['date']) {
                this.queryFormGroup.get('date')?.setValue(new Date(params['date'] + DateFormat.START_HOUR));
                set(this.exportMetadata, 'date', params['date']);
            }

            if (params['face_id'] && params['date']) {
                this.getFaceAvailability(parseInt(params['face_id']), params['date']);
            }

            this.getPlaylist();
        });

        this.getOrigins();
    }

    ngOnDestroy(): void {
        this.stopValidatePlaylistInterval.next();
        this.stopValidatePlaylistInterval.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Validate if the face has a licence of the service smart player
     */
    private getFaceHasLicence(): void {
        this.loading.licence = true;

        const params = {
            fields: ['id', 'enabled', 'unit', 'face', 'playlist_sort_type', 'schedule'],
            unit_faces: this.queryFormGroup.get('face_id')?.value,
        };
        this.licencesService.getAll(params).subscribe({
            next: (response) => {
                this.loading.licence = false;

                if (response.data.length > 0) {
                    this.licence = response.data[0];

                    const unit = {
                        ...response.data[0].unit,
                        face: response.data[0].face,
                    };

                    set(this.exportMetadata, 'unit', unit);
                    this.getScheduleSegments();
                } else {
                    this.licence = null;
                    this.scheduleHours = null;
                    set(this.exportMetadata, 'unit', null);
                }
            },
            error: () => {
                this.loading.licence = false;
            },
        });
    }

    private getScheduleSegments(): void {
        if (!this.licence) {
            this.scheduleHours = null;
            return;
        }

        const scheduleId = this.licence.schedule.id;

        this.schedulesService.getSchedulesSegments(scheduleId).subscribe({
            next: (response) => {
                const date: Date = this.queryFormGroup.get('date')?.value;
                const dayName = this.daysDictionary[date.getDay()];
                const scheduleDay = response.data.find((scheduleDay: ScheduleDay) => scheduleDay.day === dayName);

                if (!scheduleDay?.hours?.length) {
                    this.scheduleHours = null;
                    return;
                }

                const hours = new Set<string>();
                scheduleDay.hours.forEach((segment) => {
                    const startHour = parseInt(segment.start.slice(0, 2));
                    const endSegment = segment.end ?? '';
                    const endHour = parseInt(endSegment.slice(0, 2));
                    const endMinute = parseInt(endSegment.slice(3, 5));

                    // "23:59:59" incluir la hora 23
                    // "23:00:00" no incluir la hora 23
                    const hasEndMinute = endMinute > 0;
                    const limit = hasEndMinute ? endHour + 1 : endHour;

                    for (let hour = startHour; hour < limit; hour++) {
                        hours.add(`${hour.toString().padStart(2, '0')}:00`);
                    }
                });

                this.scheduleHours = hours;
            },
            error: () => {
                this.scheduleHours = null;
            },
        });
    }

    private getFaceAvailability(faceId: number, date: string): void {
        this.loading.availability = true;
        this.occupationPercentage = null;
        this.occupationSeconds = null;

        this.availabilityService.getFacesFullAvailability([faceId], date, date, true).subscribe({
            next: (response) => {
                this.loading.availability = false;

                if (!response?.data) return;

                const faceData = Object.values(response.data)[0];
                if (!faceData?.length) return;

                const { available_seconds, total_seconds } = faceData[0];

                if (!total_seconds) return;

                const occupied = total_seconds - available_seconds;
                const percentage = (occupied / total_seconds) * 100;
                const decimals = percentage < 1 ? 2 : 0;

                this.occupationPercentage = Math.min(Numbers.toFixed(percentage, decimals), 100);
                this.occupationSeconds = { occupied: occupied, total: total_seconds };
            },
            error: () => {
                this.loading.availability = false;
            },
        });
    }

    private getOrigins(): void {
        const haveMercadooh =
            this.profileService.profile.client?.services?.find((service) => service.id === ServiceId.MERCADOOH) !==
            undefined;

        const columnIndex: number = this.filterColumns.findIndex((column) => column.filter === 'origin');

        if (columnIndex === -1 || !this.filterColumns[columnIndex]) return;

        if (haveMercadooh && this.filterColumns[columnIndex].dataSource) {
            this.filterColumns[columnIndex].dataSource?.push({
                key: Origin.MERCADOOH,
                name: 'services.mercadooh',
            });
        }

        const params = {
            fields: ['id', 'third_party'],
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

    /**
     * Fetch the amazon s3 to get the play in plain text
     */
    private getPlaylist(): void {
        if (!this.queryFormGroup.controls['face_id'].value || !this.queryFormGroup.controls['date'].value) return;

        this.loading.playlist = true;
        this.loading.arts = true;

        this.syncedHours = [];
        this.failedHours = [];

        this.arts.playlist = [];
        this.arts.playlog = [];
        this.artList.clear();

        this.mediaIdList.clear();

        this.playlist = [];
        this.playlog = [];

        this.summary = {
            total: 0,
            reproduced: 0,
            scheduled: 0,
            compliance_rate: 0,
        };

        this.summaryMonetization = [];

        this.campaigns.clear();

        this.playListService
            .getPlaylist(this.queryFormGroup.controls['date'].value, this.queryFormGroup.controls['face_id'].value)
            .pipe(
                concatMap((response) => {
                    this.updateDate.playlist = new Date(response.headers.get('Last-Modified') as string);

                    if (response.headers.get('X-Amz-Meta-Autogenerated')) {
                        this.isPlaylistAutogenerated = true;
                    } else {
                        this.isPlaylistAutogenerated = false;
                    }

                    return this.readFile(response.body as Blob);
                })
            )
            .subscribe({
                next: (result) => {
                    this.playlist = this.parseStringToPlaylist(result);

                    if (this.playlist.length > 0) {
                        this.playlist.forEach((playlist) => {
                            // we check if the playlist has an art_id or media_id
                            if (playlist.art_id) {
                                this.artList.set(playlist.art_id, null);
                            } else {
                                this.mediaIdList.add(playlist.media_id);
                            }

                            // we check if the playlist has a campaign_id
                            if (playlist.campaign_id) {
                                this.campaigns.set(playlist.campaign_id, null);
                            }
                        });

                        this.getPlaylog();
                    } else {
                        this.exportData = {
                            playlist: [],
                            playlog: [],
                        };
                        this.loading.playlist = false;
                        this.loading.arts = false;
                    }
                },
                error: () => {
                    this.loading.playlist = false;
                },
            });
    }

    private getPlaylog(): void {
        // If it is a future date, we don't need to fetch the playlog
        if (isFuture(this.queryFormGroup.get('date')?.value)) {
            this.summary = {
                total: this.playlist.length,
                reproduced: 0,
                scheduled: this.playlist.length,
                compliance_rate: 0,
            };

            this.loading.playlist = false;

            this.getArts();

            return;
        }

        // If it is today, we need to fetch the playlog until the current hour
        const maxHour = isToday(this.queryFormGroup.get('date')?.value) ? new Date().getHours() - 1 : 23;

        // Array of requests
        const observables: Observable<string>[] = [];

        let playlog: Playlist[] = [];

        for (let hour = 0; hour <= maxHour; hour++) {
            observables.push(
                this.playListService
                    .getPlaylog(
                        this.queryFormGroup.get('date')?.value,
                        this.queryFormGroup.get('face_id')?.value,
                        padStart(hour.toString(), 2, '0')
                    )
                    .pipe(
                        concatMap((response) => {
                            this.updateDate.playlog = new Date(response.headers.get('Last-Modified') as string);
                            return this.readFile(response.body as Blob);
                        }),
                        tap((result) => {
                            const data = this.parseStringToPlaylist(result);

                            const validatedData = data.filter((item) => {
                                // Filter out items that do not match the current hour
                                return item.start_time.slice(0, 2) === padStart(hour.toString(), 2, '0');
                            });

                            validatedData.forEach((playlog) => {
                                // we check if the playlog has an art_id or media_id
                                if (playlog.art_id) {
                                    this.artList.set(playlog.art_id, null);
                                } else {
                                    this.mediaIdList.add(playlog.media_id);
                                }

                                // we check if the playlog has a campaign_id
                                if (playlog.campaign_id) {
                                    this.campaigns.set(playlog.campaign_id, null);
                                }
                            });

                            playlog = union(playlog, validatedData);

                            this.syncedHours.push(`${padStart(hour.toString(), 2, '0')}:00`);
                        }),
                        catchError(() => {
                            this.failedHours.push(`${padStart(hour.toString(), 2, '0')}:00`);
                            return [];
                        })
                    )
            );
        }

        // Concat all the requests and subscribe to it
        concat(...observables).subscribe({
            complete: () => {
                this.playlog = cloneDeep(playlog);
                this.loading.playlist = false;

                this.setExhibition();
                this.getSummary(maxHour);
                this.getArts();
            },
        });
    }

    private setExhibition(): void {
        // Fill the reproduced field in the playlist and playlog
        this.playlist.forEach((playlist) => {
            const item = this.playlog.find((playlog) => playlog.start_time === playlist.start_time);
            if (item) {
                playlist.reproduced = true;
            }
        });

        this.playlog.forEach((playlog) => {
            const item = this.playlist.find((playlist) => playlist.start_time === playlog.start_time);
            if (item) {
                playlog.programmed = true;
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private getSummary(maxHour: number): void {
        // Calculate the totales
        this.summary.total = this.playlist.length;

        // Calculate the reproduced
        this.summary.reproduced = this.playlist.filter((item) => item.reproduced).length;

        // If date is today, we need to calculate the scheduled playlists
        if (maxHour !== 23) {
            const currentHour = new Date().getHours();
            const currentMinute = new Date().getMinutes();

            const index = this.playlist.findIndex((item) => {
                return (
                    parseInt(item.start_time.split(':')[0]) > currentHour ||
                    (parseInt(item.start_time.split(':')[0]) === currentHour &&
                        parseInt(item.start_time.split(':')[1]) > currentMinute)
                );
            });

            const playList = this.playlist.slice(index);

            this.summary.scheduled = playList.length;
        } else {
            this.summary.scheduled = 0;
        }

        // Calculate the compliance rate
        if (this.summary.total > 0) {
            this.summary.compliance_rate = Number(
                ((this.summary.reproduced / (this.summary.total - this.summary.scheduled)) * 100).toFixed(0)
            );
        } else {
            this.summary.compliance_rate = 0;
        }
    }

    private getArts(): void {
        this.loading.arts = true;

        const artIds = new Set();
        const medias = new Set();

        this.artList.forEach((value, key) => artIds.add(key));

        this.mediaIdList.forEach((media) => medias.add(media));

        if (artIds.size === 0 && medias.size === 0) {
            this.loading.arts = false;
            return;
        }

        const params = {
            fields: ['id', 'media_id', 'path', 'name', 'size', 'duration', 'type', 'campaigns', 'campaign', 'origin'],
            sort: { id: SortDirection.DESC },
            paginate: false,
        };

        const observables = [];

        if (artIds.size > 0) {
            observables.push(
                this.artsService.getArts({ ...params, ids: Array.from(artIds) }).pipe(
                    tap((response) => {
                        if (response.data.length > 0) {
                            this.artList.forEach((value, key) => {
                                const art = response.data.find((item) => item.id === key);
                                if (art) this.artList.set(key, art);
                            });
                        }
                    })
                )
            );
        }

        if (medias.size > 0) {
            observables.push(
                this.artsService.getArts({ ...params, medias: Array.from(medias.values()) }).pipe(
                    tap((response) => {
                        if (response.data.length > 0) {
                            this.mediaIdList.forEach((media) => {
                                const art = response.data.find((item) => item.media_id === media);
                                if (art && !this.artList.get(art.id)) {
                                    this.artList.set(art.id, art);
                                }
                            });
                        }
                    })
                )
            );
        }

        concat(...observables).subscribe({
            complete: () => {
                this.setArtId();
                this.setArts();

                this.setOrigin();
                this.setSales();
                this.setMonetization();
                this.setSummaryArts();
                this.setProgrammaticEfficiency();
                this.setSummaryMonetization();
                this.setExportData();

                this.getCampaigns();

                this.loading.arts = false;
            },
        });
    }

    private setArtId(): void {
        this.playlist.forEach((playlist) => {
            if (playlist.art_id) return;

            this.artList.forEach((value, key) => {
                if (value?.media_id === playlist.media_id) {
                    playlist.art_id = key;
                }
            });
        });

        this.playlog.forEach((playlog) => {
            if (playlog.art_id) return;

            this.artList.forEach((value, key) => {
                if (value?.media_id === playlog.media_id) {
                    playlog.art_id = key;
                }
            });
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setArts(): void {
        this.playlist.forEach((playlist) => {
            if (playlist.art_id) {
                const art = this.artList.get(playlist.art_id);
                if (art) playlist.art = art;
            }
        });

        this.playlog.forEach((playlog) => {
            if (playlog.art_id) {
                const art = this.artList.get(playlog.art_id);
                if (art) playlog.art = art;
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setOrigin(): void {
        this.playlist.forEach((playlist) => {
            if (playlist.art_id) {
                const art = this.artList.get(playlist.art_id);
                if (art) playlist.origin = art.origin;
            }
        });

        this.playlog.forEach((playlog) => {
            if (playlog.art_id) {
                const art = this.artList.get(playlog.art_id);
                if (art) playlog.origin = art.origin;
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setSales(): void {
        this.playlist.forEach((playlist) => {
            const playlog = this.playlog.find((item) => item.start_time === playlist.start_time);

            if (playlist.distribution_type === 'deletable') {
                if (playlog && playlog.origin && this.programmaticOriginList.includes(playlog.origin)) {
                    playlist.is_sale = true;
                } else {
                    playlist.is_sale = false;
                }
            } else {
                if (playlog && playlog.art_id === playlist.art_id) {
                    playlist.is_sale = true;
                } else {
                    playlist.is_sale = false;
                }
            }
        });

        this.playlog.forEach((playlog) => {
            const playlist = this.playlist.find((item) => item.start_time === playlog.start_time);

            if (playlog.distribution_type === 'deletable') {
                if (playlog.origin && this.programmaticOriginList.includes(playlog.origin)) {
                    playlog.is_sale = true;
                } else {
                    playlog.is_sale = false;
                }
            } else {
                if (playlist && playlist.art_id === playlog.art_id) {
                    playlog.is_sale = true;
                } else {
                    playlog.is_sale = false;
                }
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setMonetization(): void {
        this.playlist.forEach((playlist) => {
            if (!playlist.art_id) return;

            const art = this.artList.get(playlist.art_id);

            if (!art) return;

            if (art.origin && this.programmaticOriginList.includes(art.origin)) {
                playlist.monetization = 'programmatic_sale';
            } else if (playlist.campaign_id) {
                playlist.monetization = 'direct_sale';
            } else {
                playlist.monetization = 'house_ads';
            }
        });

        this.playlog.forEach((playlog) => {
            if (!playlog.art_id) return;

            const art = this.artList.get(playlog.art_id);

            if (!art) return;

            if (art.origin && this.programmaticOriginList.includes(art.origin)) {
                playlog.monetization = 'programmatic_sale';
            } else if (playlog.campaign_id) {
                playlog.monetization = 'direct_sale';
            } else {
                playlog.monetization = 'house_ads';
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setProgrammaticEfficiency(): void {
        const deletableItems = this.playlog.filter((playlog) => {
            const art = playlog.art_id ? this.artList.get(playlog.art_id) : null;
            return playlog.distribution_type === 'deletable' || art?.origin === Origin.MAGNITE;
        });
        const total = deletableItems.length;

        const programmatic = deletableItems.filter((p) => p.monetization === 'programmatic_sale').length;
        const not_programmatic = total - programmatic;

        const compliance_rate = total > 0 ? Number(((programmatic / total) * 100).toFixed(0)) : 0;
        this.effiency = {
            total: total,
            programmatic: programmatic,
            not_programmatic: not_programmatic,
            compliance_rate: compliance_rate,
        };
    }

    private getCampaigns(): void {
        this.loading.campaigns = true;

        const campaignIds = new Set<number>();

        this.campaigns.forEach((value, key) => campaignIds.add(key));

        if (campaignIds.size === 0) {
            this.loading.campaigns = false;
            return;
        }

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            ids: Array.from(campaignIds),
        };
        this.campaignsService.getCampaigns(params).subscribe({
            next: (response) => {
                response.data.forEach((campaign) => {
                    this.campaigns.set(campaign.id, campaign);
                });

                this.setCampaigns();

                this.loading.campaigns = false;
            },
        });
    }

    private setCampaigns(): void {
        this.playlist.forEach((playlist) => {
            if (playlist.campaign_id) {
                const campaign = this.campaigns.get(playlist.campaign_id);
                if (campaign) playlist.campaign = campaign;
            }
        });

        this.playlog.forEach((playlog) => {
            if (playlog.campaign_id) {
                const campaign = this.campaigns.get(playlog.campaign_id);
                if (campaign) playlog.campaign = campaign;
            }
        });

        this.playlist = cloneDeep(this.playlist);
        this.playlog = cloneDeep(this.playlog);
    }

    private setSummaryArts(): void {
        this.playlist.forEach((playlist) => {
            if (!playlist.art_id) return;

            const art =
                this.arts.playlist.find(
                    (a) =>
                        a.art_id === playlist.art_id &&
                        a.distribution_type === playlist.distribution_type &&
                        a.campaign_id === playlist.campaign_id
                ) || null;

            if (art) return;

            this.arts.playlist.push({
                art_id: playlist.art_id,
                distribution_type: playlist.distribution_type,
                campaign_id: playlist.campaign_id,
            });
        });

        this.playlog.forEach((playlog) => {
            if (!playlog.art_id) return;
            const art =
                this.arts.playlog.find(
                    (a) =>
                        a.art_id === playlog.art_id &&
                        a.distribution_type === playlog.distribution_type &&
                        a.campaign_id === playlog.campaign_id
                ) || null;

            if (art) return;

            this.arts.playlog.push({
                art_id: playlog.art_id,
                distribution_type: playlog.distribution_type,
                campaign_id: playlog.campaign_id,
            });
        });
    }

    private setSummaryMonetization(): void {
        const summaryMap: Record<string, number> = {};

        this.playlog.forEach((playlog) => {
            if (playlog.monetization === 'programmatic_sale') {
                if (!playlog.origin) return;
                summaryMap[playlog.origin] = (summaryMap[playlog.origin] || 0) + 1;
            } else if (playlog.monetization) {
                summaryMap[playlog.monetization] = (summaryMap[playlog.monetization] || 0) + 1;
            }
        });

        const summary: BasicSelector<number>[] = Object.entries(summaryMap)
            .map(([label, value]) => ({ label, value }))
            .sort((a, b) => b.value - a.value);

        this.summaryMonetization = summary;
    }

    private setExportData(): void {
        this.exportData = {
            playlist: [],
            playlog: [],
        };

        this.playlist.forEach((playlist) => {
            this.exportData.playlist.push({
                ...playlist,
                art: playlist.art_id ? this.artList.get(playlist.art_id) : null,
            });
        });

        this.playlog.forEach((playlog) => {
            this.exportData.playlog.push({
                ...playlog,
                art: playlog.art_id ? this.artList.get(playlog.art_id) : null,
            });
        });

        this.exportData = cloneDeep(this.exportData);
    }

    private readFile(file: Blob): Observable<string> {
        return new Observable((observer) => {
            const reader = new FileReader();
            reader.readAsText(file);
            reader.onload = () => {
                observer.next(reader.result as string);
                observer.complete();
            };
        });
    }

    /**
     * Converts the character to FileTypes
     * @param character : string - Character to be converted to FileTypes
     * @returns : FileTypes - FileTypes
     */
    private parseCharacterToFileType(character: 'v' | 'i' | 'h'): FileTypes {
        switch (character) {
            case 'v':
                return FileTypes.video;
            case 'i':
                return FileTypes.image;
            case 'h':
                return FileTypes.html;
            default:
                return FileTypes.image;
        }
    }

    /**
     * Converts the character to DistributionType
     * @param character : string - Character to be converted to DistributionType
     * @returns : string - DistributionType
     */
    private parseCharacterToDistributionType(character: string): string | null {
        switch (character) {
            case 'd':
                return 'deletable';
            case 'i':
                return 'immutable';
            case 'e':
                return 'editable';
            default:
                return null;
        }
    }

    /**
     * Converts the playlist string to an array of Playlist
     * @param playlist : string - Playlist in string format
     * @returns  Playlist[] - Array of Playlist
     */
    private parseStringToPlaylist(playlist: string): Playlist[] {
        if (playlist.trim().length === 0) return [];

        const lines = playlist
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 0);

        if (lines.length === 0) return [];

        const isHeaderPresent = new RegExp(/^[a-zA-Z_]+(,[a-zA-Z_]+)*$/).test(lines[0]);

        let headers: string[] = [];
        let dataLines = lines;

        if (isHeaderPresent) {
            headers = lines[0].split(',');
            dataLines = lines.slice(1);
        }

        const parsedPlaylist: Playlist[] = [];

        dataLines.forEach((line) => {
            const values = line.split(',');
            const dataMap: Record<string, string> = {};

            if (isHeaderPresent) {
                headers.forEach((key, index) => {
                    dataMap[key] = values[index] || '';
                });
            } else {
                [
                    dataMap['media_id'],
                    dataMap['art_type'],
                    dataMap['duration'],
                    dataMap['start_time'],
                    dataMap['auto_adjust'],
                    dataMap['distribution_type'],
                    dataMap['is_default_art'],
                    dataMap['loop_index'],
                    dataMap['campaign_id'],
                ] = values;
            }

            if (
                !dataMap['media_id'] ||
                (!dataMap['art_type'] && !dataMap['format']) ||
                !dataMap['duration'] ||
                (!dataMap['start_time'] && !dataMap['time_start']) ||
                !dataMap['distribution_type'] ||
                !dataMap['is_default_art']
            ) {
                return;
            }

            parsedPlaylist.push({
                art_id: dataMap['art_id'] && dataMap['art_id'] !== '0' ? parseInt(dataMap['art_id']) : null,
                media_id: dataMap['media_id'],
                art_type: dataMap['art_type']
                    ? this.parseCharacterToFileType(dataMap['art_type'] as 'v' | 'i' | 'h')
                    : this.parseCharacterToFileType(dataMap['format'] as 'v' | 'i' | 'h'),
                duration: parseInt(dataMap['duration']),
                start_time: dataMap['start_time']
                    ? map(chunk(dataMap['start_time'].split(''), 2), (value) => value.join('')).join(':')
                    : map(chunk(dataMap['time_start'].split(''), 2), (value) => value.join('')).join(':'),
                auto_adjust: dataMap['auto_adjust']
                    ? dataMap['auto_adjust'] === '1' || dataMap['auto_adjust'] === 'True'
                    : dataMap['autoadjust']
                      ? dataMap['autoadjust'] === '1' || dataMap['autoadjust'] === 'True'
                      : true,
                distribution_type: this.parseCharacterToDistributionType(dataMap['distribution_type']),
                is_default_art: dataMap['is_default_art'] === '1' || dataMap['is_default_art'] === 'True',
                campaign_id:
                    dataMap['campaign_id'] && dataMap['campaign_id'] !== '0' ? parseInt(dataMap['campaign_id']) : null,
                third_party_id:
                    dataMap['third_party_id'] && dataMap['third_party_id'] !== '0'
                        ? parseInt(dataMap['third_party_id'])
                        : null,
                reproduced: false,
                programmed: false,
                monetization: null,
            });
        });

        return parsedPlaylist;
    }

    private validatePlaylistUpdate(): void {
        if (!this.queryFormGroup.controls['face_id'].value || !this.queryFormGroup.controls['date'].value) return;

        if (!this.updateDate.playlist) {
            // If the playlist has not been loaded yet, we set a timeout to send the request after 6 seconds.
            setTimeout(() => {
                this.getPlaylist();
            }, 6000);

            return;
        }

        this.stopValidatePlaylistInterval.next();

        // Stop the automatic interval after 1 minute
        const stopAutomaticInterval = timer(60000);

        // Start the automatic interval to check for updates every 6 seconds
        interval(6000)
            .pipe(
                takeUntil(stopAutomaticInterval),
                takeUntil(this.stopValidatePlaylistInterval),
                finalize(() => {
                    this.loading.playlist = false;
                })
            )
            .subscribe(() => {
                this.playListService
                    .getPlaylistHeaders(
                        this.queryFormGroup.controls['date'].value,
                        this.queryFormGroup.controls['face_id'].value
                    )
                    .subscribe({
                        next: (response) => {
                            const lastModified = new Date(response.headers.get('Last-Modified') as string);

                            if (lastModified > this.updateDate.playlist!) {
                                this.stopValidatePlaylistInterval.next();
                                this.getPlaylist();
                            }
                        },
                    });
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public setView(index: number): void {
        this.selectedTabOption = index;
    }

    public get dateFormControls() {
        return this.queryFormGroup.controls['date'] as FormControl;
    }

    public getSearch(search: string | null): void {
        this.search = search;
    }

    public getPlaylistColumns(value: Columns[]): void {
        this.playlistColumns = value;
    }

    public getPlaylogColumns(value: Columns[]): void {
        this.playlogColumns = value;
    }

    public canRebuildPlaylist(): string | null {
        const haveSmartPlayer =
            this.profileService.profile.client?.services?.find((service) => service.id === ServiceId.SMART_PLAYER) !==
            undefined;

        if (!haveSmartPlayer) {
            return 'services.smart_player_not_found';
        }

        if (!this.licence) {
            return 'licence.smart_player_not_found';
        }

        if (!this.licence.enabled) {
            return 'disabled.licence';
        }

        if (isPast(this.queryFormGroup.get('date')?.value) && !isToday(this.queryFormGroup.get('date')?.value)) {
            return 'playlist.rebuild_past_date';
        }

        return null;
    }

    public rebuildPlaylist(): void {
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
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading.rebuildPlaylist = true;

                    const params = {
                        units_faces_id: this.queryFormGroup.get('face_id')?.value,
                        start_date: Dates.format(this.queryFormGroup.get('date')?.value, DateFormat.DATE_01),
                        end_date: Dates.format(this.queryFormGroup.get('date')?.value, DateFormat.DATE_01),
                    };
                    this.playListService.updatePlaylist<string>(params).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);

                            this.loading.rebuildPlaylist = false;
                            this.loading.playlist = true;

                            this.validatePlaylistUpdate();
                        },
                        error: () => {
                            this.loading.rebuildPlaylist = false;
                        },
                    });
                }
            });
    }

    public onFacesChange(): void {
        this.licence = null;

        this.router.navigate([], {
            queryParams: {
                face_id: this.queryFormGroup.controls['face_id'].value,
            },
            queryParamsHandling: 'merge',
        });
    }

    public onDateChange(): void {
        this.router.navigate([], {
            queryParams: {
                date: Dates.format(this.queryFormGroup.controls['date'].value, DateFormat.DATE_01),
            },
            queryParamsHandling: 'merge',
        });
    }

    public onSchedulesDialog(): void {
        if (!this.licence?.schedule) return;

        const date = this.queryFormGroup.controls['date'].value as Date | null;

        this.matDialog.open(SchedulesDialogComponent, {
            data: {
                label: this.licence.unit.name,
                sublabel: this.licence.face.type.name,
                schedule: this.licence.schedule,
                date: date ?? new Date(),
            },
            width: '100%',
            maxWidth: '400px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public onHoursChange(): void {
        this.filterForm = this.filterFormGroup.value;
    }

    public onExhibitionChange(): void {
        this.filterForm = this.filterFormGroup.value;
    }

    public onFileTypeChange(): void {
        this.filterForm = this.filterFormGroup.value;
    }

    public getFilters(): void {
        this.filterForm = this.filterFormGroup.value;
    }

    public openDialogToViewArts(type: 'playlist' | 'playlog'): void {
        this.matDialog.open(ViewArtsDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                date: this.exportMetadata.date,
                unit: this.exportMetadata.unit,
                type: type,
                arts: this.artList,
                campaigns: this.campaigns,
                list: type === 'playlist' ? this.playlist : this.playlog,
            },
        });
    }

    public openDialogToViewArtsReproductions(): void {
        this.matDialog.open(ViewArtsReproductionsDialogComponent, {
            width: '100%',
            maxWidth: '90vw',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                date: this.exportMetadata.date,
                unit: this.exportMetadata.unit,
                arts: this.artList,
                campaigns: this.campaigns,
                playlist: this.playlist,
                playlog: this.playlog,
            },
        });
    }

    public openSyncHoursDialog(): void {
        // All schedule hours sorted, or fallback to synced+failed if no schedule
        const allScheduleHours = this.scheduleHours
            ? [...this.scheduleHours].sort()
            : [...this.syncedHours, ...this.failedHours].sort();

        const hourEntries = allScheduleHours.map((hour) => ({
            hour: hour,
            synced: this.syncedHours.includes(hour),
            failed: this.failedHours.includes(hour),
            pending: !this.syncedHours.includes(hour) && !this.failedHours.includes(hour),
        }));

        this.matDialog.open(SyncHoursDialogComponent, {
            width: '100%',
            maxWidth: '400px',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                date: this.queryFormGroup.get('date')?.value,
                unit: this.exportMetadata.unit,
                hourEntries: hourEntries,
            },
        });
    }

    public get syncHoursSummary(): { synced: number; total: number } {
        const total = this.scheduleHours ? this.scheduleHours.size : this.syncedHours.length + this.failedHours.length;

        const synced = this.scheduleHours
            ? this.syncedHours.filter((h) => this.scheduleHours!.has(h)).length
            : this.syncedHours.length;

        return { synced: synced, total: total };
    }

    /**
     * Calculate percentage with fixed decimals
     * @param numerator - numerator value
     * @param denominator - denominator value
     * @param decimals - number of decimals (default: 0)
     * @returns formatted percentage string
     */
    public calculatePercentage = (numerator: number, denominator: number, decimals = 0): string => {
        if (denominator <= 0) return '0';
        return ((numerator / denominator) * 100).toFixed(decimals);
    };

    public get occupationTooltip(): string {
        if (!this.occupationSeconds) return '';

        const { occupied, total } = this.occupationSeconds;

        const occupancy = (occupied / total) * 100;

        const decimals = occupancy < 1 ? 2 : 0;

        const occupancyPercentage = Numbers.toFixed(occupancy, decimals);
        const availabilityPercentage = 100 - occupancyPercentage;

        return [
            `${this.translate.instant('occupied.label')}: ${occupancyPercentage}%`,
            `${this.translate.instant('available.label')}: ${availabilityPercentage}%`,
            `${this.translate.instant('total.label')}: 100%`,
        ].join('\n');
    }
}
