import { Clipboard } from '@angular/cdk/clipboard';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent, FuseAlertType } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, allTypes } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IncidenceObservation } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.model';
import { IncidencesObservationsService } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.service';
import { Incidence, IncidenceRequest, incidencesTypeData } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, Subject, map } from 'rxjs';

@Component({
    selector: 'app-incidences-creation',
    templateUrl: './incidences-creation.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatMenuModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianUserComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianNumbersPipe,
        FuseAlertComponent,
    ],
})
export class IncidencesCreationComponent implements IDeactivateComponent {
    private file: File | null = null;

    public formGroup: FormGroup;
    public descriptionFormControl: FormControl;
    public allowedTypes: string[] = [...allTypes];
    public lastIncidence: Incidence | null = null;
    public observations: IncidenceObservation[] = [];
    public resetChange = new Subject<void>();

    public loading = {
        lastIncidence: false,
        observations: false,
        general: false,
    };

    public fuseAlertTypeMap: Record<string, FuseAlertType> = {
        finalized: 'success',
        escalated: 'warning',
        pending: 'error',
    };

    public categorySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'incidences/categories',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public unitSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'type_unit.name',
        },
        serviceParams: {
            route: 'units',
            params: {
                fields: ['id', 'name', 'type_unit.name'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.ASC },
            },
        },
    };

    public incidencesTypeData = incidencesTypeData;

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private translateService: TranslateService,
        private incidencesService: IncidencesService,
        private cancelationService: CancelationService,
        private incidencesObservationsService: IncidencesObservationsService
    ) {
        this.formGroup = new FormGroup({
            categories_id: new FormControl<string | null>(null, Validators.required),
            units_id: new FormControl<number | null>(null, Validators.required),
        });

        this.descriptionFormControl = new FormControl<string>('', [
            Validators.required,
            Validators.minLength(3),
            Validators.maxLength(250),
        ]);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLastManualIncidence(unitId: number): void {
        this.loading.lastIncidence = true;
        this.lastIncidence = null;
        this.observations = [];

        const params: QueryParams = {
            fields: [],
            sort: { id: SortDirection.DESC },
            offset: 1,
            limit: 1,
            units: unitId,
            type: 'manual',
        };

        this.incidencesService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.lastIncidence = response.data[0];

                    if (this.lastIncidence.status === 'pending') {
                        this.formGroup.controls['categories_id'].disable();
                    } else {
                        this.formGroup.controls['categories_id'].enable();
                    }

                    this.getObservations(this.lastIncidence.id);
                } else {
                    this.formGroup.controls['categories_id'].enable();
                }

                this.loading.lastIncidence = false;
            },
            error: () => {
                this.loading.lastIncidence = false;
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

    private addIncidence(): void {
        const params: IncidenceRequest = {
            captured_at: Dates.format(new Date(), DateFormat.DATETIME_01),
            type: 'manual',
            units_id: this.formGroup.controls['units_id'].value,
            categories_id: this.formGroup.controls['categories_id'].value,
        };

        this.incidencesService.create(params).subscribe({
            next: (response) => {
                this.lastIncidence = response.data;
                this.addIncidenceObservation(response.data.id, false);
            },
            error: () => {
                this.formGroup.enable();
                this.descriptionFormControl.enable();
                this.loading.general = false;
            },
        });
    }

    private addIncidenceObservation(incidenceId: number, addObservation = true): void {
        if (this.file) {
            const formData = new FormData();

            formData.append('file', this.file, this.file.name);
            formData.append('type', Files.getTypeOfMimeType(this.file.type) ?? '');
            formData.append('incidences_id', incidenceId.toString());

            if (this.descriptionFormControl.value) formData.append('description', this.descriptionFormControl.value);

            this.incidencesObservationsService.upload(formData).subscribe({
                next: (response) => {
                    if (addObservation) {
                        this.observations.unshift(response.data);
                    } else {
                        this.observations = [response.data];
                    }

                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.controls['categories_id'].disable();

                    this.file = null;

                    this.descriptionFormControl.addValidators(Validators.required);
                    this.descriptionFormControl.reset();
                    this.descriptionFormControl.enable();
                    this.resetChange.next();

                    this.loading.general = false;
                },
                error: (error: HttpErrorResponse) => {
                    this.invianMessages.error(error.error?.message || error.message);

                    this.formGroup.enable();
                    this.descriptionFormControl.enable();
                    this.loading.general = false;
                },
            });
        } else {
            const params = {
                incidences_id: incidenceId,
                description: this.descriptionFormControl.value,
            };

            this.incidencesObservationsService.create(params).subscribe({
                next: (response) => {
                    if (addObservation) {
                        this.observations.unshift(response.data);
                    } else {
                        this.observations = [response.data];
                    }

                    this.invianMessages.success(response.message);
                    this.formGroup.enable();
                    this.formGroup.controls['categories_id'].disable();

                    this.descriptionFormControl.reset();
                    this.descriptionFormControl.enable();

                    this.loading.general = false;
                },
                error: () => {
                    this.formGroup.enable();
                    this.descriptionFormControl.enable();
                    this.loading.general = false;
                },
            });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onUnitChange(id: number | null): void {
        if (!id) return;
        this.getLastManualIncidence(id);
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(false, this.formGroup.dirty, '/dashboard/incidences')
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
    }

    public save(): void {
        if (this.disableSave) {
            return;
        }

        this.loading.general = true;
        this.formGroup.disable();
        this.descriptionFormControl.disable();

        if (!this.lastIncidence || this.lastIncidence.status !== 'pending') {
            this.addIncidence();
        } else {
            this.addIncidenceObservation(this.lastIncidence.id);
        }
    }

    public onFileChange(files: File[]): void {
        if (files.length === 0) {
            this.file = null;
            return;
        }

        this.file = files[0];

        this.descriptionFormControl.removeValidators(Validators.required);
        this.descriptionFormControl.updateValueAndValidity();
    }

    /**
     * Alert User about  Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public get disableSave(): boolean {
        return (
            !this.formGroup.dirty ||
            this.formGroup.invalid ||
            this.loading.general ||
            (!this.file && this.descriptionFormControl.invalid)
        );
    }

    public download(url: string | null): void {
        Files.open(BaseUrl.format(url));
    }

    public copyToClipboard(): void {
        if (!this.lastIncidence) return;

        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${this.lastIncidence.unit.name}\n`;

        if (this.lastIncidence.type_face) {
            text += `${this.translateService.instant('face_type.label')}: ${this.lastIncidence.type_face.name}\n`;
        }

        text += `${this.translateService.instant('incidence_type.label')}: ${this.translateService.instant(
            this.lastIncidence.type + '.label'
        )}\n`;

        text += `${this.translateService.instant('incidence_category.label')}: ${this.lastIncidence.category.name}\n`;

        if (this.lastIncidence.image_url) {
            text += `URL: ${BaseUrl.format(this.lastIncidence.image_url)}\n`;
        }

        if (this.lastIncidence.captured) {
            if (this.lastIncidence.captured.by) {
                text += `${this.translateService.instant('captured.by')}: ${
                    this.lastIncidence.captured.by.name + ' ' + this.lastIncidence.captured.by.lastname
                }\n`;
            }

            text += `${this.translateService.instant('capture_date.label')}: ${Dates.format(
                this.lastIncidence.captured.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        if (this.lastIncidence.diagnostic) {
            text += `${this.translateService.instant('diagnostic.label')}: ${this.lastIncidence.diagnostic.name}\n`;
        }

        if (this.lastIncidence.diagnosed) {
            if (this.lastIncidence.diagnosed.by) {
                text += `${this.translateService.instant('diagnosed.by')}: ${
                    this.lastIncidence.diagnosed.by.name + ' ' + this.lastIncidence.diagnosed.by.lastname
                }\n`;
            }

            if (this.lastIncidence.diagnosed.at) {
                text += `${this.translateService.instant('diagnostic_date.label')}: ${Dates.format(
                    this.lastIncidence.diagnosed.at,
                    DateFormat.DATETIME_01
                )}\n`;
            }
        }

        if (this.lastIncidence.finalized) {
            if (this.lastIncidence.finalized.path) {
                text += `URL: ${BaseUrl.format(this.lastIncidence.finalized.path)}\n`;
            }

            if (this.lastIncidence.finalized.by) {
                text += `${this.translateService.instant('finalized.by')}: ${
                    this.lastIncidence.finalized.by.name + ' ' + this.lastIncidence.finalized.by.lastname
                }\n`;
            }

            if (this.lastIncidence.finalized.at) {
                text += `${this.translateService.instant('end_date.label')}: ${Dates.format(
                    this.lastIncidence.finalized.at,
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
}
