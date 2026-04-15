import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ConvertInTaskDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/convert-in-task-dialog/convert-in-task-dialog.component';
import { MarkAsResolvedDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/mark-as-resolved-dialog/mark-as-resolved-dialog.component';
import { IncidenceObservation } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.model';
import { IncidencesObservationsService } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.service';
import { Incidence, incidencesTypeData } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-incidences-details',
    templateUrl: './incidences-details.component.html',
    imports: [
        TranslateModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianUserComponent,
        InvianMediaFilesComponent,
        InvianHeaderDetailsComponent,
        InvianNumbersPipe,
    ],
})
export class IncidencesDetailsComponent implements OnInit {
    private id: number | null = null;
    public incidence?: Incidence | null;
    public observations: IncidenceObservation[] = [];

    public loading = {
        general: false,
        observations: false,
        update: false,
    };

    public incidencesTypeData = incidencesTypeData;

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private activatedRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private incidencesService: IncidencesService,
        private incidencesObservationsService: IncidencesObservationsService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getIncidence();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getIncidence(): void {
        if (!this.id) return;

        this.loading.general = true;
        this.incidencesService.get(this.id).subscribe({
            next: (response) => {
                this.incidence = response.data;
                this.loading.general = false;

                this.getObservations(this.incidence.id);
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    private getObservations(incidenceId: number): void {
        this.loading.observations = true;

        const params = {
            incidences: incidenceId,
            sort: { id: SortDirection.DESC },
            paginate: false,
        };

        this.incidencesObservationsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.observations = response.data;
                }

                this.loading.observations = false;
            },
            error: () => {
                this.loading.observations = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public download(url: string | null): void {
        Files.open(BaseUrl.format(url));
    }

    public copyToClipboard(): void {
        if (!this.incidence) return;

        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${this.incidence.unit.name}\n`;

        if (this.incidence.type_face) {
            text += `${this.translateService.instant('face_type.label')}: ${this.incidence.type_face.name}\n`;
        }

        text += `${this.translateService.instant('incidence_type.label')}: ${this.translateService.instant(
            this.incidence.type + '.label'
        )}\n`;

        text += `${this.translateService.instant('incidence_category.label')}: ${this.incidence.category.name}\n`;

        if (this.incidence.image_url) {
            text += `URL: ${BaseUrl.format(this.incidence.image_url)}\n`;
        }

        if (this.incidence.captured) {
            if (this.incidence.captured.by) {
                text += `${this.translateService.instant('captured.by')}: ${
                    this.incidence.captured.by.name + ' ' + this.incidence.captured.by.lastname
                }\n`;
            }

            text += `${this.translateService.instant('capture_date.label')}: ${Dates.format(
                this.incidence.captured.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        if (this.incidence.diagnostic) {
            text += `${this.translateService.instant('diagnostic.label')}: ${this.incidence.diagnostic.name}\n`;
        }

        if (this.incidence.diagnosed) {
            if (this.incidence.diagnosed.by) {
                text += `${this.translateService.instant('diagnosed.by')}: ${
                    this.incidence.diagnosed.by.name + ' ' + this.incidence.diagnosed.by.lastname
                }\n`;
            }

            if (this.incidence.diagnosed.at) {
                text += `${this.translateService.instant('diagnostic_date.label')}: ${Dates.format(
                    this.incidence.diagnosed.at,
                    DateFormat.DATETIME_01
                )}\n`;
            }
        }

        if (this.incidence.finalized) {
            if (this.incidence.finalized.path) {
                text += `URL: ${BaseUrl.format(this.incidence.finalized.path)}\n`;
            }

            if (this.incidence.finalized.by) {
                text += `${this.translateService.instant('finalized.by')}: ${
                    this.incidence.finalized.by.name + ' ' + this.incidence.finalized.by.lastname
                }\n`;
            }

            if (this.incidence.finalized.at) {
                text += `${this.translateService.instant('end_date.label')}: ${Dates.format(
                    this.incidence.finalized.at,
                    DateFormat.DATETIME_01
                )}\n`;
            }
        }

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public copyObservationToClipboard(data: IncidenceObservation): void {
        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${data.unit.name}\n`;

        if (data.face?.type.name) {
            text += `${this.translateService.instant('face_type.label')}: ${data.face?.type.name}\n`;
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

    /**
     * Open a modal to mark as resolved and establish the diagnostic
     */
    public markAsResolved(): void {
        if (!this.incidence) return;

        this.loading.update = true;
        this.matDialog
            .open(MarkAsResolvedDialogComponent, {
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '375px',
                data: this.incidence,
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result) {
                    this.loading.update = false;
                    return;
                }

                this.loading.update = false;
                this.getIncidence();
            });
    }

    /**
     * Convert an incidence to an order task
     */
    public convertInTask(): void {
        if (!this.incidence) return;

        this.loading.update = true;
        this.matDialog
            .open(ConvertInTaskDialogComponent, {
                width: '95%',
                maxWidth: '500px',
                maxHeight: '90vh',
                data: this.incidence,
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result) {
                    this.loading.update = false;
                    return;
                }

                this.loading.update = false;
                this.getIncidence();
            });
    }
}
