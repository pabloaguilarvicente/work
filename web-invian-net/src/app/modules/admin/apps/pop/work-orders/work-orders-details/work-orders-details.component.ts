import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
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
import { WorkOrderCampaign } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns/work-orders-campaigns.model';
import { WorkOrdersCampaignsService } from '@modules/admin/apps/pop/work-orders/work-orders-campaigns/work-orders-campaigns.service';
import { PopWOInstruction } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.model';
import { WorkOrdersInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-instructions/work-orders-instructions.service';
import { PopWorkOrder } from '@modules/admin/apps/pop/work-orders/work-orders.model';
import { PopWorkOrdersService } from '@modules/admin/apps/pop/work-orders/work-orders.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignFaceArtDatesParams } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Person } from '@shared/models/person.model';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PersonService } from '@shared/services/person.service';
import { addSeconds } from 'date-fns';
import { get } from 'lodash-es';
import { Observable, Subject, catchError, concat, tap } from 'rxjs';

interface FileUpload {
    file: File;
    workOrderInstruction: PopWOInstruction;
}

@Component({
    selector: 'app-work-orders-details',
    templateUrl: 'work-orders-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianMediaFilesComponent,
        InvianUploadComponent,
        InvianUserComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        InvianFileDecorationPipe,
        FuseAlertComponent,
    ],
})
export class PopWorkOrdersDetailsComponent implements OnInit {
    private webWatermark = true;

    public workOrder?: PopWorkOrder;
    public workOrderInstructions: PopWOInstruction[] = [];
    public loading = {
        general: true,
        submit: false,
    };
    public allowedTypes: Record<string, string[]> = {
        image: typeImage,
        video: typeVideo,
        file: [...typeImage, ...typeVideo],
    };
    public filesUpload: FileUpload[] = [];
    public resetSubjects = new Map<number, Subject<void> | undefined>();
    public workOrderCampaign: WorkOrderCampaign | null = null;
    public personsById = new Map<number, Person>();
    public distributionArts = new Set<number>();

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private activatedRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private popWorkOrdersService: PopWorkOrdersService,
        private workOrdersInstructionsService: WorkOrdersInstructionsService,
        private woCampaignsService: WorkOrdersCampaignsService,
        private personService: PersonService,
        private campaignsDistributionService: CampaignsDistributionService,
        private generalSettingsPopService: GeneralSettingsPopService
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                const id = parseInt(params['id']);
                this.getWorkOrder(id);
                this.getWorkOrderInstructions(id);
            }
        });
    }

    ngOnInit(): void {
        this.getSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getWorkOrder(id: number): void {
        this.popWorkOrdersService.get(id).subscribe({
            next: (response) => {
                this.workOrder = response.data;
                this.getWorkOrderCampaigns(id);
            },
        });
    }

    private getWorkOrderCampaigns(id: number): void {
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
            work_orders: id,
        };
        this.woCampaignsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.workOrderCampaign = response.data[0];
                    this.markDistributions();
                }
            },
        });
    }

    private markDistributions(): void {
        if (!this.workOrder || !this.workOrderCampaign) return;

        const campaignId = this.workOrderCampaign.campaign.id;
        const unitFaceId = this.workOrder.unit?.face?.id;

        if (!campaignId || !unitFaceId) return;

        const params: Partial<CampaignFaceArtDatesParams> = {
            fields: ['id', 'campaign.art', 'campaign.face', 'art'],
            campaigns: campaignId,
            units_faces: unitFaceId,
            paginate: false,
        };
        this.campaignsDistributionService.getAll(params).subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    response.data.forEach((distribution) => {
                        this.distributionArts.add(distribution.art.id);
                    });
                }
            },
        });
    }

    private getWorkOrderInstructions(id: number): void {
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
                'created_at',
                'created_by',
                'finalized',
            ],
            sort: { id: SortDirection.DESC },
            paginate: false,
            work_orders: id,
        };
        this.workOrdersInstructionsService.getAll(params).subscribe({
            next: (response) => {
                this.workOrderInstructions = response.data;
                this.loading.general = false;

                this.getPesons();
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    private getPesons(): void {
        const usersIds = new Set<number>();

        this.workOrderInstructions.forEach((item) => {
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

    public getResetSubject(instructionId: number): Subject<void> | undefined {
        if (!this.resetSubjects.has(instructionId)) {
            this.resetSubjects.set(instructionId, new Subject<void>());
        }
        return this.resetSubjects.get(instructionId);
    }

    public copyToClipboard(data: PopWOInstruction): void {
        const campaign = this.workOrderCampaign?.campaign;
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
        this.resetSubjects.forEach((subject) => {
            if (subject) {
                subject.next();
            }
        });
    }

    public submit(): void {
        if (this.filesUpload.length === 0 || this.loading.submit) return;

        this.loading.submit = true;

        const observables: Observable<ResponseI<PopWOInstruction>>[] = [];
        const successfulUploads: number[] = [];
        const failedUploads: number[] = [];

        this.filesUpload.forEach((file, index) => {
            observables.push(
                this.workOrdersInstructionsService
                    .upload(file.workOrderInstruction.id, this.prepareFileForm(file, index))
                    .pipe(
                        tap((response) => {
                            if (response && response.data) {
                                successfulUploads.push(file.workOrderInstruction.id);
                            }
                        }),
                        catchError(() => {
                            failedUploads.push(file.workOrderInstruction.id);
                            return [];
                        })
                    )
            );
        });

        concat(...observables).subscribe({
            complete: () => {
                if (successfulUploads.length > 0) {
                    successfulUploads.forEach((instructionId) => {
                        this.resetSubjects.set(instructionId, undefined);
                    });
                }

                if (failedUploads.length > 0) {
                    failedUploads.forEach((instructionId) => {
                        const resetSubject = this.resetSubjects.get(instructionId);
                        if (resetSubject) {
                            resetSubject.next();
                        }
                    });
                }

                if (failedUploads.length > 0) {
                    this.invianMessages.error('files.error');
                } else {
                    this.invianMessages.success('files.success');
                }

                this.filesUpload = [];

                if (this.workOrder && successfulUploads.length > 0) {
                    this.getWorkOrder(this.workOrder.id);
                    this.getWorkOrderInstructions(this.workOrder.id);
                }

                this.loading.submit = false;
            },
        });
    }
}
