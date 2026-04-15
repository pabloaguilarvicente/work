import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass, UpperCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IUngroupedFile } from '@modules/admin/apps/pop/files/files.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface CaptureViewDialogData {
    unit: IUnit;
    file: IUngroupedFile;
}

@Component({
    selector: 'app-capture-view-dialog',
    templateUrl: 'capture-view-dialog.component.html',
    imports: [
        NgClass,
        UpperCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class CaptureViewDialogComponent implements OnInit {
    public seeArtFormControl = new FormControl<boolean>(false);

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private translateService: TranslateService,
        @Inject(MAT_DIALOG_DATA) public data: CaptureViewDialogData,
        private invianFiltersService: InvianFiltersService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        this.seeArtFormControl.setValue(savedFilters.seeArtSelected ?? false);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public seeArtSelected(): void {
        this.invianFiltersService.set('seeArtSelected', this.seeArtFormControl.value);
    }

    public onCopy(): void {
        let text = '';

        this.translateService
            .get(['unit.label', 'capture.label', 'date.label', 'url.label', 'art.label', 'name.label', 'code.label'])
            .subscribe((translations: Record<string, string>) => {
                text += `*${translations['unit.label']}*: ${this.data.unit.name} | ${this.data.unit.face.type.name}\n`;

                text += `*${translations['capture.label']}*\n`;
                text += `${translations['date.label']}: ${Dates.format(this.data.file.captured.at, DateFormat.DATETIME_01)}\n`;
                text += `${translations['url.label']}: ${BaseUrl.format(this.data.file.path)}\n`;

                text += `*${translations['art.label']}*\n`;
                text += `${translations['name.label']}: ${this.data.file.art.name}\n`;
                text += `${translations['code.label']}: ${this.data.file.art.media_id ?? ''}\n`;
                text += `${translations['url.label']}: ${BaseUrl.format(this.data.file.art.path)}\n`;
            });

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }
}
