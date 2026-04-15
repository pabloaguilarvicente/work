/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass, UpperCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { ArtPlaylist, CampaignPlaylist, Playlist } from '@modules/admin/cms/playlist/playlist.model';
import { TranslateModule } from '@ngx-translate/core';

interface ViewArtsData {
    date: string;
    unit: any;
    type: 'playlist' | 'playlog';
    arts: Map<number, ArtPlaylist | null>;
    campaigns: Map<number, CampaignPlaylist | null>;
    list: Playlist[];
}

interface ArtDuration {
    art_id: number;
    distribution_type: string | null;
    is_default_art: boolean;
    campaign_id: number | null;
    totalDuration: number;
    totalReproductions: number;
}

@Component({
    selector: 'app-view-arts-dialog',
    templateUrl: './view-arts.component.html',
    imports: [
        NgClass,
        RouterLink,
        LowerCasePipe,
        UpperCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
    ],
})
export class ViewArtsDialogComponent implements OnInit {
    public artsDuration: ArtDuration[] = [];
    public searchControl = new FormControl<string | null>(null);

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ViewArtsData,
        public matDialogRef: MatDialogRef<ViewArtsDialogComponent>
    ) {}

    ngOnInit(): void {
        this.getArtsDuration();
    }

    public get filteredArtsDuration(): ArtDuration[] {
        const term = (this.searchControl.value || '').toLowerCase().trim();

        if (!term) return this.artsDuration;

        return this.artsDuration.filter((item) => {
            const art = this.data.arts.get(item.art_id);
            const name = (art?.name || '').toLowerCase();
            const mediaId = (art?.media_id ? art.media_id.toString() : '').toLowerCase();
            const campaignName = item.campaign_id
                ? (this.data.campaigns.get(item.campaign_id)?.name || '').toLowerCase()
                : '';

            return name.includes(term) || mediaId.includes(term) || campaignName.includes(term);
        });
    }

    private getArtsDuration(): void {
        const durations: ArtDuration[] = [];

        this.data.list.forEach((playlist) => {
            if (!playlist.art_id) return;

            const duration =
                durations.find(
                    (d) =>
                        d.art_id === playlist.art_id &&
                        d.distribution_type === playlist.distribution_type &&
                        d.campaign_id === playlist.campaign_id
                ) || null;

            if (duration) {
                duration.totalDuration += playlist.duration;
                duration.totalReproductions += 1;
            } else {
                durations.push({
                    art_id: playlist.art_id,
                    distribution_type: playlist.distribution_type,
                    is_default_art: playlist.is_default_art,
                    campaign_id: playlist.campaign_id,
                    totalDuration: playlist.duration,
                    totalReproductions: 1,
                });
            }
        });

        this.artsDuration = durations.sort((a, b) => b.totalDuration - a.totalDuration);
    }
}
