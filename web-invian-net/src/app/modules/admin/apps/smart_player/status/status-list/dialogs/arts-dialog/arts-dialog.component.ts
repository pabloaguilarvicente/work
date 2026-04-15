import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass, UpperCasePipe } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SmartPlayerArt, SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

export interface ArtsDialogData {
    unit: SmartPlayerLicence['unit'];
    face: SmartPlayerLicence['face'];
    arts: SmartPlayerArt[];
}

@Component({
    selector: 'app-arts-dialog',
    templateUrl: './arts-dialog.component.html',
    imports: [
        NgClass,
        UpperCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianDurationPipe,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianFileSizesPipe,
    ],
})
export class ArtsDialogComponent {
    public columns: Columns[] = [
        {
            header: { key: 'path', label: 'art.label' },
            cell: 'path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: false,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'art.type', label: 'type.label' },
            cell: 'art.type',
            type: 'template',
            sortable: false,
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
            header: { key: 'downloaded_at', label: 'downloaded' },
            cell: 'downloaded_at',
            type: 'template',
            sortable: false,
            hide: { label: 'downloaded', visible: true },
        },
        {
            header: { key: 'copy', label: '' },
            cell: 'copy',
            type: 'template',
            sortable: false,
            hide: { label: 'copy', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ArtsDialogData,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public copyToClipboard(row: Art): void {
        if (!row) return;
        const texto = this.art2String(row);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }
}
