import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { typeImage, typeVideo } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ViiaPopSettings } from '@modules/admin/apps/pop/settings/general/general.model';
import { GeneralSettingsPopService } from '@modules/admin/apps/pop/settings/general/general.service';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/pop/settings/licences/licences.service';
import { WorkOrderCampaign } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns/work-orders-campaigns.model';
import { WorkOrdersCampaignsService } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns/work-orders-campaigns.service';
import { PopWOInstruction } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.model';
import { WorkOrdersInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Person } from '@shared/models/person.model';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PersonService } from '@shared/services/person.service';
import { addSeconds, format } from 'date-fns';
import { get } from 'lodash-es';
import { Observable, Subject, catchError, concat } from 'rxjs';

interface FileUpload {
    file: File;
    workOrderInstruction: PopWOInstruction;
}

@Component({
    selector: 'app-work-orders-grouped',
    templateUrl: 'work-orders-grouped.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatInputModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianMediaFilesComponent,
        InvianUploadComponent,
        InvianUserComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianFileDecorationPipe,
    ],
})
export class PopWorkOrdersGroupedComponent implements OnInit {
    private webWatermark = true;

    public licenceId?: number;
    public licence?: PopLicence;
    public dateFormControl = new FormControl<Date | null>(null);
    public loading = {
        general: false,
        submit: false,
    };
    public instructionsWorkOrders = new Map<number, PopWOInstruction[]>();
    public allowedTypes: Record<string, string[]> = {
        image: typeImage,
        video: typeVideo,
        file: [...typeImage, ...typeVideo],
    };
    public filesUpload: FileUpload[] = [];
    public resetChange = new Subject<void>();
    public workOrderCampaign = new Map<number, WorkOrderCampaign>();
    public personsById = new Map<number, Person>();

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private activatedRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private licencesService: LicencesService,
        private workOrdersInstructionsService: WorkOrdersInstructionsService,
        private woCampaignsService: WorkOrdersCampaignsService,
        private personService: PersonService,
        private generalSettingsPopService: GeneralSettingsPopService
    ) {
        this.activatedRoute.queryParams.subscribe((params) => {
            if (params['date']) {
                this.dateFormControl.setValue(new Date(params['date'] + DateFormat.START_HOUR));
            }
        });

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.licenceId = parseInt(params['id'], 10);
            }
        });
    }

    ngOnInit(): void {
        this.getLicence();
        this.getWorkOrdersInstructions();
        this.getSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLicence(): void {
        if (!this.licenceId) return;

        this.licencesService.get(this.licenceId).subscribe({
            next: (response) => {
                this.licence = response.data;
            },
        });
    }

    private getWorkOrdersInstructions(): void {
        this.loading.general = true;

        const params = {
            fields: [
                'id',
                'status',
                'value',
                'start_date',
                'is_required',
                'instruction.id',
                'instruction.name',
                'instruction.type',
                'art',
                'order.id',
                'order.status',
                'order.licences_id',
                'order.description',
                'created_at',
                'created_by',
                'finalized',
            ],
            sort: { id: SortDirection.DESC },
            paginate: false,
            licences: this.licenceId,
            campaign_date: this.dateFormControl.value
                ? format(this.dateFormControl.value, DateFormat.DATE_01)
                : undefined,
        };
        this.workOrdersInstructionsService.getAll(params).subscribe({
            next: (response) => {
                this.instructionsWorkOrders = new Map();

                response.data.forEach((workOrderInstruction) => {
                    const instructionId = workOrderInstruction.instruction.id;

                    if (this.instructionsWorkOrders.has(instructionId)) {
                        const instructionsWorkOrder = this.instructionsWorkOrders.get(instructionId) ?? [];
                        instructionsWorkOrder.push(workOrderInstruction);
                        this.instructionsWorkOrders.set(instructionId, instructionsWorkOrder);
                    } else {
                        this.instructionsWorkOrders.set(instructionId, [workOrderInstruction]);
                    }
                });

                this.getWorkOrderCampaigns(response.data);
                this.getPesons(response.data);
            },
            complete: () => {
                this.loading.general = false;
            },
        });
    }

    private getWorkOrderCampaigns(data: PopWOInstruction[]): void {
        const workOrdersIds = new Set<number>();

        data.forEach((item) => {
            workOrdersIds.add(item.order.id);
        });

        if (workOrdersIds.size === 0) return;

        const params = {
            fields: [
                'id',
                'work_order.id',
                'campaign.id',
                'campaign.name',
                'campaign.contract_code',
                'campaign.start_date',
                'campaign.finish_date',
                'campaign.advertiser',
            ],
            work_orders: Array.from(workOrdersIds),
        };
        this.woCampaignsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    this.workOrderCampaign.set(item.work_order.id, item);
                });
            },
        });
    }

    private getPesons(data: PopWOInstruction[]): void {
        const usersIds = new Set<number>();

        data.forEach((item) => {
            if (item.finalized) usersIds.add(item.finalized.by);
        });

        if (usersIds.size === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: Array.from(usersIds),
        };

        this.personService.getPersons(params).subscribe({
            next: (response) => {
                response.data.forEach((person) => {
                    this.personsById.set(person.user.id, person);
                });
            },
        });
    }

    /**
     * Get Settings
     */
    private getSettings(): void {
        this.generalSettingsPopService.getSettings<ViiaPopSettings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.webWatermark = get(response.data[0], 'options.watermark.web.enabled', true);
                }
            },
        });
    }

    private prepareFileForm(data: FileUpload, secondsToAdd = 0): FormData {
        const formData = new FormData();

        const date = addSeconds(new Date(), secondsToAdd);

        formData.append('licences_id', data.workOrderInstruction.order.licences_id.toString());
        formData.append('arts_id', data.workOrderInstruction.art.id.toString());
        formData.append('instructions_id', data.workOrderInstruction.instruction.id.toString());
        formData.append('file', data.file);
        formData.append('captured_at', `${Dates.format(date, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`);
        formData.append('captured_date_at', Dates.format(date, DateFormat.DATE_01));
        formData.append('set_datetime', this.webWatermark.toString());
        formData.append('finalized_at', `${Dates.format(date, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`);

        return formData;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onDateChange(): void {
        this.getWorkOrdersInstructions();
    }

    public copyToClipboard(data: PopWOInstruction): void {
        const campaign = this.workOrderCampaign.get(data.order.id)?.campaign;
        let texto = '';

        this.translateService
            .get([
                'instruction.label',
                'art.label',
                'art.code',
                'work_order.start_date',
                'campaign.label',
                'advertiser.label',
                'finalized.by',
                'end_date.label',
            ])
            .subscribe((translation) => {
                texto += `${translation['instruction.label']}: ${data.instruction.name}\n`;
                texto += `${translation['art.label']}: ${data.art.name}\n`;
                texto += `${translation['art.code']}: ${data.art.media_id}\n`;
                texto += `${translation['work_order.start_date']}: ${data.start_date}\n`;

                if (campaign) {
                    texto += `${translation['campaign.label']}: ${campaign.name}\n`;
                    texto += `${translation['advertiser.label']}: ${campaign.advertiser.name}\n`;
                }

                if (data.finalized) {
                    const person = this.personsById.get(data.finalized.by);

                    if (person) {
                        texto += `${translation['finalized.by']}: ${person?.name} ${person?.lastname}\n`;
                    }

                    texto += `${translation['end_date.label']}: ${Dates.format(data.finalized.at, DateFormat.DATETIME_01)}\n`;
                }

                if (data.value) {
                    texto += `URL: ${BaseUrl.format(data.value)}\n`;
                }
            });

        this.clipboard.copy(texto);
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public onFileChange(files: File[], data: PopWOInstruction): void {
        if (files.length === 0 || data.value) return;

        this.filesUpload.push({
            file: files[0],
            workOrderInstruction: data,
        });
    }

    public onFileDelete(data: PopWOInstruction): void {
        this.filesUpload = this.filesUpload.filter((file) => file.workOrderInstruction.id !== data.id);
    }

    public cancel(): void {
        this.filesUpload = [];
        this.resetChange.next();
    }

    public submit(): void {
        if (this.filesUpload.length === 0 || this.loading.submit) return;

        this.loading.submit = true;

        const observables: Observable<ResponseI<PopWOInstruction>>[] = [];
        const errors: HttpErrorResponse[] = [];

        this.filesUpload.forEach((file, index) => {
            observables.push(
                this.workOrdersInstructionsService
                    .upload(file.workOrderInstruction.id, this.prepareFileForm(file, index))
                    .pipe(
                        catchError((error: HttpErrorResponse) => {
                            errors.push(error);
                            return [];
                        })
                    )
            );
        });

        concat(...observables).subscribe({
            complete: () => {
                if (errors.length > 0) {
                    this.invianMessages.error('files.error');
                } else {
                    this.invianMessages.success('files.success');
                }

                this.filesUpload = [];

                this.getWorkOrdersInstructions();

                this.loading.submit = false;
            },
        });
    }
}
