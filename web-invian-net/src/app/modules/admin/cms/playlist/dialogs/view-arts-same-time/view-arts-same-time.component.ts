import { LowerCasePipe, NgClass, UpperCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { ArtPlaylist, Playlist } from '@modules/admin/cms/playlist/playlist.model';
import { TranslateModule } from '@ngx-translate/core';

interface ViewArtsSameTimeData {
    type: 'playlist' | 'playlog';
    item: Playlist;
    art: ArtPlaylist;
    arts: Map<number, ArtPlaylist | null>;
    list: Playlist[];
}

interface playlistAnalysisData {
    isSameArt: boolean;
    artAtSameTime: Playlist | undefined;
    artBefore: Playlist | undefined;
    artAfter: Playlist | undefined;
}

@Component({
    selector: 'app-view-arts-same-time-dialog',
    templateUrl: './view-arts-same-time.component.html',
    imports: [
        NgClass,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        LowerCasePipe,
        UpperCasePipe,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class ViewArtsSameTimeDialogComponent implements OnInit {
    public playlistAnalysisData: playlistAnalysisData | null = null;

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: ViewArtsSameTimeData) {}

    ngOnInit(): void {
        this.analizePlaylist();
    }

    // Convertir tiempos a Date para comparaciones precisas
    private parseTime = (time: string) => {
        const [hours, minutes, seconds] = time.split(':').map(Number);
        return new Date(0, 0, 0, hours, minutes, seconds);
    };

    private analizePlaylist(): void {
        if (!this.data.item || !this.data.list) return;

        const selectedTime = this.parseTime(this.data.item.start_time);

        // Buscar arte en el mismo tiempo
        const sameTimeArte = this.data.list.find(
            (log) => this.parseTime(log.start_time).getTime() === selectedTime.getTime()
        );

        // Buscar arte anterior
        const beforeArte = [...this.data.list]
            .reverse()
            .find((log) => this.parseTime(log.start_time).getTime() < selectedTime.getTime());

        // Buscar arte posterior
        const afterArte = this.data.list.find(
            (log) => this.parseTime(log.start_time).getTime() > selectedTime.getTime()
        );

        this.playlistAnalysisData = {
            isSameArt: sameTimeArte?.art_id === this.data.item.art_id,
            artAtSameTime: sameTimeArte,
            artBefore: beforeArte,
            artAfter: afterArte,
        };
    }
}
