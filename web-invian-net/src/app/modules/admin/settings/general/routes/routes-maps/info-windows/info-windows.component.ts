/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, TemplateRef, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianStreetViewDialogComponent } from '@invian/components/google-map/invian-street-view-dialog/invian-street-view-dialog.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-info-windows',
    templateUrl: './info-windows.component.html',
    styleUrls: ['./info-windows.component.scss'],
    imports: [MatTabsModule, MatTooltipModule, MatIconModule, TranslateModule, InvianMediaFilesComponent],
})
export class InfoWindowsComponent {
    @ViewChild('template', { static: true }) template!: TemplateRef<any>;

    constructor(public dialog: MatDialog) {}

    public openStreetView(marker: any): void {
        this.dialog.open(InvianStreetViewDialogComponent, {
            autoFocus: false,
            data: marker,
        });
    }
}
