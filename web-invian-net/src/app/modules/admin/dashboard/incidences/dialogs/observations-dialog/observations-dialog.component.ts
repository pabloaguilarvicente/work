import { Clipboard } from '@angular/cdk/clipboard';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IncidenceObservation } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.model';
import { IncidencesObservationsService } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.service';
import { Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-observations-dialog',
    templateUrl: './observations-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatDialogModule,
        TranslateModule,
        InvianUserComponent,
        InvianMediaFilesComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class ObservationsDialogComponent implements OnInit {
    public loading = false;
    public observations: IncidenceObservation[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Incidence,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private incidencesObservationsService: IncidencesObservationsService
    ) {}

    ngOnInit(): void {
        this.getObservations();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getObservations(): void {
        if (!this.data.id) return;

        this.loading = true;

        const params = {
            incidences: this.data.id,
            sort: { id: SortDirection.DESC },
            paginate: false,
        };

        this.incidencesObservationsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.observations = response.data;
                }

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public download(url: string | null): void {
        Files.open(BaseUrl.format(url));
    }

    public copyObservationToClipboard(data: IncidenceObservation): void {
        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${data.unit.name}\n`;

        if (data.face?.type.name) {
            text += `${this.translateService.instant('face_type.label')}: ${data.face.type.name}\n`;
        }

        text += `${this.translateService.instant('unit_type.label')}: ${data.unit.type.name}\n`;

        if (data.description) {
            text += `${this.translateService.instant('description.label')}: ${data.description}\n`;
        }

        if (data.path) {
            text += `URL: ${BaseUrl.format(data.path)}\n`;
        }

        if (data.created) {
            text += `${this.translateService.instant('created_by.label')}: ${
                data.created.by ? data.created.by.name + ' ' + data.created.by.lastname : 'Invian'
            }\n`;

            text += `${this.translateService.instant('created_date.label')}: ${Dates.format(
                data.created.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }
}
