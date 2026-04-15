/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { ArtPlaylist, CampaignPlaylist, Playlist } from '@modules/admin/cms/playlist/playlist.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { padStart } from 'lodash-es';

interface ViewArtsReproductionsData {
    date: string;
    unit: any;
    arts: Map<number, ArtPlaylist | null>;
    campaigns: Map<number, CampaignPlaylist | null>;
    playlist: Playlist[];
    playlog: Playlist[];
}

interface DataSource {
    art_id: number;
    art: ArtPlaylist | null;
    distribution_type: string | null;
    is_default_art: boolean;
    campaign_id: number | null;
    campaign: CampaignPlaylist | null;
    total: {
        playlist: number;
        playlog: number;
    };
    counts: {
        playlist: HourlyCount;
        playlog: HourlyCount;
    };
}

type HourlyCount = Record<string, number>;

@Component({
    selector: 'app-view-arts-reproductions',
    templateUrl: './view-arts-reproductions.component.html',
    imports: [
        NgClass,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        MatSlideToggle,
        ReactiveFormsModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianCallbackPipe,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianNumbersPipe,
    ],
})
export class ViewArtsReproductionsDialogComponent implements OnInit {
    public searchControl = new FormControl<string | null>(null);
    public dataSource: DataSource[] = [];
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
            type: 'template',
            sortable: false,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'template',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'origin', label: 'origin.label' },
            cell: 'origin',
            type: 'template',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'template',
            sortable: false,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'distribution_type', label: 'distribution_type.label' },
            cell: 'distribution_type',
            type: 'template',
            sortable: true,
            hide: { label: 'distribution_type.label', visible: true },
        },
        {
            header: { key: 'reproductions', label: 'reproductions.label' },
            cell: 'reproductions',
            type: 'template',
            sortable: false,
            hide: { label: 'reproductions.label', visible: true },
        },
    ];
    public groupedTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                key: 'grouped',
                name: 'art.grouped',
            },
            {
                key: 'ungrouped',
                name: 'art.distribution_type_grouped',
            },
            {
                key: 'campaigns_grouped',
                name: 'campaign.grouped',
            },
            {
                key: 'campaigns_and_distribution_type',
                name: 'campaign.distribution_type_grouped',
            },
        ],
    };
    public sort: Sort = { active: 'art_id', direction: SortDirection.DESC };
    public hours = Array.from({ length: 24 }, (_, i) => padStart(i.toString(), 2, '0'));
    public showZeroRowsControl = new FormControl<boolean>(false, { nonNullable: true });
    public groupedTypeFormControl = new FormControl<string>('grouped', { nonNullable: true });
    public displayedColumns: Columns[] = [];

    private originalDataSource: DataSource[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ViewArtsReproductionsData,
        public matDialogRef: MatDialogRef<ViewArtsReproductionsDialogComponent>,
        private invianFiltersService: InvianFiltersService
    ) {
        this.setColumns();
    }

    ngOnInit(): void {
        this.setDataSource();
        this.recoverFilters();

        setTimeout(() => {
            this.updateHourColumnsVisibility();
            this.onGroupedTypeChange();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        this.showZeroRowsControl.setValue(savedFilters.seeZeroSelected ?? false);
    }

    private setColumns(): void {
        for (const hour of this.hours) {
            this.columns.push({
                header: { key: hour, label: hour },
                cell: hour,
                type: 'template',
                sortable: false,
                hide: { label: hour, visible: true },
            });
        }
    }

    private setDataSource() {
        const arts: DataSource[] = [];

        this.data.playlist.forEach((playlist) => {
            if (!playlist.art_id) return;

            const art =
                arts.find(
                    (a) =>
                        a.art_id === playlist.art_id &&
                        a.distribution_type === playlist.distribution_type &&
                        a.campaign_id === playlist.campaign_id
                ) || null;

            if (art) return;

            arts.push({
                art_id: playlist.art_id,
                art: this.data.arts.get(playlist.art_id) || null,
                distribution_type: playlist.distribution_type,
                is_default_art: playlist.is_default_art,
                campaign_id: playlist.campaign_id,
                campaign: playlist.campaign_id ? this.data.campaigns.get(playlist.campaign_id) || null : null,
                total: {
                    playlist: 0,
                    playlog: 0,
                },
                counts: {
                    playlist: {},
                    playlog: {},
                },
            });
        });

        this.data.playlog.forEach((playlog) => {
            if (!playlog.art_id) return;

            const art =
                arts.find(
                    (a) =>
                        a.art_id === playlog.art_id &&
                        a.distribution_type === playlog.distribution_type &&
                        a.campaign_id === playlog.campaign_id
                ) || null;

            if (art) return;

            arts.push({
                art_id: playlog.art_id,
                art: this.data.arts.get(playlog.art_id) || null,
                distribution_type: playlog.distribution_type,
                is_default_art: playlog.is_default_art,
                campaign_id: playlog.campaign_id,
                campaign: playlog.campaign_id ? this.data.campaigns.get(playlog.campaign_id) || null : null,
                total: {
                    playlist: 0,
                    playlog: 0,
                },
                counts: {
                    playlist: {},
                    playlog: {},
                },
            });
        });

        this.originalDataSource = arts;

        this.originalDataSource.forEach((data) => {
            data.total.playlist = this.getTotals(data, this.data.playlist);
            data.counts.playlist = this.getCounts(data, this.data.playlist);

            data.total.playlog = this.getTotals(data, this.data.playlog);
            data.counts.playlog = this.getCounts(data, this.data.playlog);
        });

        this.dataSource = [...this.originalDataSource];
    }

    private getTotals(data: DataSource, playlist: Playlist[]): number {
        return playlist.reduce(
            (acc, p) =>
                acc +
                (p.art_id === data.art_id &&
                p.distribution_type === data.distribution_type &&
                p.campaign_id === data.campaign_id
                    ? 1
                    : 0),
            0
        );
    }

    private getCounts(data: DataSource, playlist: Playlist[]): Record<string, number> {
        const counts: Record<string, number> = {};

        playlist.forEach((p) => {
            if (
                p.art_id === data.art_id &&
                p.distribution_type === data.distribution_type &&
                p.campaign_id === data.campaign_id
            ) {
                const hour = p.start_time.split(':')[0];
                counts[hour] = (counts[hour] || 0) + 1;
            }
        });

        return counts;
    }

    private groupDataByDistributionType(): void {
        const groupedArts: DataSource[] = [];

        this.originalDataSource.forEach((item) => {
            const existingArt = groupedArts.find((a) => a.art_id === item.art_id && a.campaign_id === item.campaign_id);

            if (existingArt) {
                existingArt.total.playlist += item.total.playlist;
                existingArt.total.playlog += item.total.playlog;

                Object.keys(item.counts.playlist).forEach((hour) => {
                    existingArt.counts.playlist[hour] =
                        (existingArt.counts.playlist[hour] || 0) + item.counts.playlist[hour];
                });

                Object.keys(item.counts.playlog).forEach((hour) => {
                    existingArt.counts.playlog[hour] =
                        (existingArt.counts.playlog[hour] || 0) + item.counts.playlog[hour];
                });
            } else {
                groupedArts.push({
                    art_id: item.art_id,
                    art: item.art,
                    distribution_type: null,
                    is_default_art: item.is_default_art,
                    campaign_id: item.campaign_id,
                    campaign: item.campaign,
                    total: {
                        playlist: item.total.playlist,
                        playlog: item.total.playlog,
                    },
                    counts: {
                        playlist: { ...item.counts.playlist },
                        playlog: { ...item.counts.playlog },
                    },
                });
            }
        });

        this.dataSource = groupedArts;
    }

    private groupDataByCampaignCore(includeDistributionType: boolean): void {
        const grouped: DataSource[] = [];

        this.originalDataSource.forEach((item) => {
            const campaignKey = item.campaign_id;

            const existing = grouped.find((g) => {
                const sameCampaign = g.campaign_id === campaignKey;
                return includeDistributionType
                    ? sameCampaign && g.distribution_type === item.distribution_type
                    : sameCampaign;
            });

            if (existing) {
                existing.total.playlist += item.total.playlist;
                existing.total.playlog += item.total.playlog;

                Object.keys(item.counts.playlist).forEach((hour) => {
                    existing.counts.playlist[hour] = (existing.counts.playlist[hour] || 0) + item.counts.playlist[hour];
                });

                Object.keys(item.counts.playlog).forEach((hour) => {
                    existing.counts.playlog[hour] = (existing.counts.playlog[hour] || 0) + item.counts.playlog[hour];
                });
            } else {
                grouped.push({
                    art_id: item.campaign_id ?? -1,
                    art: null,
                    distribution_type: includeDistributionType ? item.distribution_type : null,
                    is_default_art: item.is_default_art,
                    campaign_id: item.campaign_id,
                    campaign: item.campaign,
                    total: {
                        playlist: item.total.playlist,
                        playlog: item.total.playlog,
                    },
                    counts: {
                        playlist: { ...item.counts.playlist },
                        playlog: { ...item.counts.playlog },
                    },
                });
            }
        });

        this.dataSource = grouped;
    }

    private updateCampaignColumnsVisibility(hide: boolean): void {
        const artPathCol = this.columns.find((c) => c.header?.key === 'art.path');
        const artMediaIdCol = this.columns.find((c) => c.header?.key === 'art.media_id');
        const artNameCol = this.columns.find((c) => c.header?.key === 'art.name');
        const origen = this.columns.find((c) => c.header?.key === 'origin');

        if (artPathCol && artPathCol.hide) artPathCol.hide.visible = !hide;
        if (artMediaIdCol && artMediaIdCol.hide) artMediaIdCol.hide.visible = !hide;
        if (artNameCol && artNameCol.hide) artNameCol.hide.visible = !hide;
        if (origen && origen.hide) origen.hide.visible = !hide;
    }

    private updateDistributionTypeColumnVisibility(hide: boolean): void {
        const distributionTypeColumn = this.columns.find((c) => c.header?.key === 'distribution_type');

        if (distributionTypeColumn && distributionTypeColumn.hide) {
            distributionTypeColumn.hide.visible = !hide;
        }
    }

    private updateHourColumnsVisibility(): void {
        const showAllZeros = this.showZeroRowsControl.value;

        for (const hour of this.hours) {
            const column = this.columns.find((c) => c.header?.key === hour);
            if (!column) continue;

            if (!column.hide) {
                column.hide = { label: column.header.label, visible: true };
            }

            column.hide.visible =
                showAllZeros ||
                this.dataSource.some(
                    (row) => (row.counts.playlist[hour] || 0) > 0 || (row.counts.playlog[hour] || 0) > 0
                );
        }

        this.displayedColumns = this.columns.filter((column) => (column.hide ? column.hide.visible : true));
        this.displayedColumns = [...this.displayedColumns];
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getArtCounts(
        hour: string,
        hourlyCountPlaylist: HourlyCount,
        hourlyCountPlaylog: HourlyCount
    ): Record<string, number> {
        const playlistCount = hourlyCountPlaylist[hour] || 0;
        const playlogCount = hourlyCountPlaylog[hour] || 0;

        return {
            playlist: playlistCount,
            playlog: playlogCount,
        };
    }

    public seeZeroSelected(): void {
        this.invianFiltersService.set('seeZeroSelected', this.showZeroRowsControl.value);

        this.updateHourColumnsVisibility();
    }

    public onGroupedTypeChange(): void {
        const selectedValue = this.groupedTypeFormControl.value;

        switch (selectedValue) {
            case 'grouped':
                this.groupDataByDistributionType();

                this.updateDistributionTypeColumnVisibility(true);
                this.updateCampaignColumnsVisibility(false);
                break;

            case 'campaigns_grouped':
                this.groupDataByCampaignCore(false);

                this.updateDistributionTypeColumnVisibility(true);
                this.updateCampaignColumnsVisibility(true);
                break;

            case 'campaigns_and_distribution_type':
                this.groupDataByCampaignCore(true);

                this.updateDistributionTypeColumnVisibility(false);
                this.updateCampaignColumnsVisibility(true);
                break;

            default:
                this.dataSource = [...this.originalDataSource];

                this.updateDistributionTypeColumnVisibility(false);
                this.updateCampaignColumnsVisibility(false);
                break;
        }

        this.updateHourColumnsVisibility();
    }
}
