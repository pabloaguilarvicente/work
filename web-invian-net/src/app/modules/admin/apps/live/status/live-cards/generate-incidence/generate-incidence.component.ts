import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FuseAlertComponent } from '@fuse/components/alert';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IncidenceGenerated } from '@modules/admin/apps/live/status/status.model';
import { IncidencesObservationsService } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.service';
import { Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { SortDirection } from '@shared/models/query-params';
import { takeUntil } from 'rxjs';

@Component({
    selector: 'app-generate-incidence',
    templateUrl: './generate-incidence.component.html',
    imports: [
        LowerCasePipe,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        TranslateModule,
        InvianValidationErrorPipe,
        FuseAlertComponent,
    ],
})
export class GenerateIncidenceComponent extends InvianCloseDialog<GenerateIncidenceComponent> implements OnInit {
    public formGroup!: FormGroup;
    public isLoading = false;
    public lastIncidence: Incidence | null = null;

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: IncidenceGenerated,
        private matDialogRef: MatDialogRef<GenerateIncidenceComponent>,
        private invianMessages: InvianMessagesService,
        private incidencesService: IncidencesService,
        private incidencesObservationsService: IncidencesObservationsService,
        private translate: TranslateService
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();

        this.getLastManualIncidenceByFace(this.data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            description: new FormControl<string | null>(null, [Validators.maxLength(255)]),
        });

        this.onBeforeClose();
    }

    /**
     * Creates a FormData to send to the API
     * @param files : File - Screenshot
     * @returns FormData - Form data to send to the API
     */
    private createFormData(files: File): FormData {
        const formData = new FormData();

        formData.append('file', files);
        formData.append('description', this.formGroup.get('description')?.value);
        formData.append('type', 'manual');
        formData.append('captured_at', `${Dates.format(new Date(), DateFormat.DATETIME_01)}`);

        formData.append('units_faces_id', this.data.faceId.toString());
        formData.append('units_id', this.data.unitId.toString());
        return formData;
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    /**
     * Searches for the last manual incidence by face
     * @param data : IncidenceGenerated - Incidence data
     * @returns void
     */
    private getLastManualIncidenceByFace(data: IncidenceGenerated): void {
        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            offset: 1,
            limit: 1,
            units_faces: data.faceId,
            units: data.unitId,
            type: 'manual',
        };
        this.incidencesService.getAll(params).subscribe({
            next: (response) => {
                this.lastIncidence = response.data.length > 0 ? response.data[0] : null;
            },
            error: () => {
                this.lastIncidence = null;
            },
        });
    }

    /**
     * Make a request to save the incidence
     * @returns void
     */
    private addIncidence(): void {
        const formData = this.createFormData(this.data.screenshot);

        this.incidencesService
            .saveIncidence(formData)
            .pipe(takeUntil(this.matDialogRef.afterClosed()))
            .subscribe({
                next: () => {
                    this.invianMessages.success(this.translate.instant('incidence.created'));
                    this.matDialogRef.close(true);
                },
                error: () => {
                    this.isLoading = false;
                    this.formGroup.enable();
                },
            });
    }

    /**
     * Add observation to the incidence
     * @param incidenceId : number - Incidence id
     * @returns void
     */
    private addIncidenceObservation(incidenceId: number): void {
        const formData = new FormData();

        formData.append('file', this.data.screenshot);
        formData.append('type', 'image');
        formData.append('incidences_id', incidenceId.toString());

        if (this.formGroup.get('description')?.value) {
            formData.append('description', this.formGroup.get('description')?.value);
        }
        this.incidencesObservationsService.upload(formData).subscribe({
            next: () => {
                this.invianMessages.success(this.translate.instant('incidence.created'));
                this.matDialogRef.close(true);
            },
            error: () => {
                this.isLoading = false;
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Save incidence in the API
     */
    public save(): void {
        if (this.formGroup.invalid || this.isLoading) {
            return;
        }
        this.isLoading = true;
        this.formGroup.disable();

        if (!this.lastIncidence || this.lastIncidence.status !== 'pending') {
            this.addIncidence();
        } else {
            this.addIncidenceObservation(this.lastIncidence.id);
        }
    }
}
