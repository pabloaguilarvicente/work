/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import {
    CampaignProcessGroup,
    Process,
    ProcessGroup,
} from '@modules/admin/cms/campaigns/campaign-division/campaign-division-processor/campaign-division-processor.model';
import { CampaignDivisionProcessorService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division-processor/campaign-division-processor.service';
import {
    CampaignDivisionService,
    SubmittedData,
} from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { EMAILS, EMAIL_NAMES, EmailRequest } from '@shared/services/emails/emails.model';
import { EmailsService } from '@shared/services/emails/emails.service';
import { isArray, isObject } from 'lodash-es';
import { Subject, of, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaign-division-processor',
    templateUrl: './campaign-division-processor.component.html',
    animations: [fuseAnimations],
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatProgressBarModule,
        MatTooltipModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianDatesPipe,
    ],
})
export class CampaignDivisionProcessorComponent implements AfterViewInit, OnDestroy {
    private campaign: Campaign | null = null;
    private campaignArts: any[] = [];
    private campaignFaces: any[] = [];
    private distribution: any[] = [];
    private campaignArtsSelectionMap = new Map<number, number[]>();
    private campaignFacesSelectionMap = new Map<number, number[]>();
    private campaignReportsMap = new Map<number, any[]>();
    private submittedData: SubmittedData | null = null;
    private onDestroy = new Subject<void>();

    public campaignDivisions: any[] = [];
    public campaignProcessGroupStatus: 'pending' | 'in-process' | 'success' = 'pending';

    public campaignProcessGroups: CampaignProcessGroup[] = [];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private campaignDivisionService: CampaignDivisionService,
        private campaignDivisionProcessorService: CampaignDivisionProcessorService,
        private emailsService: EmailsService
    ) {}

    ngAfterViewInit(): void {
        this.getCampaign();
        this.getCampaignArts();
        this.getCampaignfaces();
        this.getDistribution();

        this.getSubmitted();
        this.getCampaignDivisions();
        this.getCampaignArtsSelectionMap();
        this.getCampaignFacesSelectionMap();
        this.getCampaignReportsMap();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getCampaign(): void {
        this.campaignDivisionService
            .getCampaign()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaign = data;
            });
    }

    private getCampaignArts(): void {
        this.campaignDivisionService
            .getCampaignArts()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignArts = data;
            });
    }

    private getCampaignfaces(): void {
        this.campaignDivisionService
            .getCampaignFaces()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignFaces = data;
            });
    }

    private getDistribution(): void {
        this.campaignDivisionService
            .getCampaignDistribution()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.distribution = data;
            });
    }

    private getSubmitted(): void {
        this.campaignDivisionService.submitted.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            if (!value || this.campaignDivisions.length < 2) return;

            this.submittedData = value;
            this.campaignProcessGroupStatus = 'in-process';

            this.updateCampaigns();
        });
    }

    private getCampaignDivisions(): void {
        this.campaignDivisionService
            .getCampaignDivisions()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignDivisions = data;
            });
    }

    private getCampaignArtsSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignArtsSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignArtsSelectionMap = data;
            });
    }

    private getCampaignFacesSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignFacesSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignFacesSelectionMap = data;
            });
    }

    private getCampaignReportsMap(): void {
        this.campaignDivisionService
            .getCampaignReportsMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaignReportsMap = data;
            });
    }

    /**
     * 1. Update the original campaign with new start and finish dates
     */
    private updateCampaigns(): void {
        if (!this.campaign || this.campaignDivisions.length === 0) return;

        // Obtengo la primera campaña
        const campaign = this.campaignDivisions[0];

        // Obtengo el grupo de procesos de actualización de campañas
        const processGroup = this.ensureProcessGroup(campaign.id, 'campaign', 'update');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.deleteDistributions();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, lo creo
        if (processGroup.process.length === 0) {
            processGroup.process.push(this.createProcess(this.campaign));
        }

        // Ejecutamos los procesos de actualización de campañas
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.updateCampaignProcess(campaign, process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.deleteDistributions();
                }
            }
        );
    }

    /**
     * 2. Delete all distributions associated with the original campaign
     */
    private deleteDistributions(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de eliminación de distribuciones
        const processGroup = this.ensureProcessGroup(campaign.id, 'distributions', 'delete');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.deleteArts();
            return;
        }

        // Obtengo las selecciones de artes y caras de la campaña
        const campaignArtsSelection = this.getCampaignArtsSelection(campaign.id);
        const campaignFacesSelection = this.getCampaignFacesSelection(campaign.id);

        // Si no hay distribuciones, artes o caras, o si todas las artes y caras están seleccionadas, marco el proceso como exitoso y avance al siguiente paso
        if (
            this.distribution.length === 0 ||
            this.campaignArts.length === 0 ||
            this.campaignFaces.length === 0 ||
            (this.campaignArts.length === campaignArtsSelection.length &&
                this.campaignFaces.length === campaignFacesSelection.length)
        ) {
            processGroup.status = 'success';
            this.deleteArts();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, los creo
        if (processGroup.process.length === 0) {
            const distributionsToDelete = this.distribution.filter(
                (item) =>
                    !campaignArtsSelection.includes(item.campaign.art.id) ||
                    !campaignFacesSelection.includes(item.campaign.face.id)
            );

            // Si no hay distribuciones para eliminar, marco el proceso como exitoso y avance al siguiente paso
            if (distributionsToDelete.length === 0) {
                processGroup.status = 'success';
                this.deleteArts();
                return;
            }

            distributionsToDelete.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Ejecutamos los procesos de eliminación de distribuciones
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.deleteDistributionProcess(process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.deleteArts();
                }
            }
        );
    }

    /**
     * 3. Delete all arts associated with the original campaign that are not selected in the new campaigns
     */
    private deleteArts(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de eliminación de artes
        const processGroup = this.ensureProcessGroup(campaign.id, 'arts', 'delete');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.deleteFaces();
            return;
        }

        // Obtengo las selecciones de artes de la campaña
        const campaignArtsSelection = this.getCampaignArtsSelection(campaign.id);

        // Si no hay artes o si todas las artes están seleccionadas, marco el proceso como exitoso y avance al siguiente paso
        if (this.campaignArts.length === 0 || this.campaignArts.length === campaignArtsSelection.length) {
            processGroup.status = 'success';
            this.deleteFaces();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, los creo
        if (processGroup.process.length === 0) {
            const artsToDelete = this.campaignArts.filter((item) => !campaignArtsSelection.includes(item.id));

            // Si no hay artes para eliminar, marco el proceso como exitoso y avance al siguiente paso
            if (artsToDelete.length === 0) {
                processGroup.status = 'success';
                this.deleteFaces();
                return;
            }

            artsToDelete.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Ejecutamos los procesos de eliminación de artes
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.deleteArtProcess(process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.deleteFaces();
                }
            }
        );
    }

    /**
     * 4. Delete all faces associated with the original campaign that are not selected in the new campaigns
     */
    private deleteFaces(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de eliminación de caras
        const processGroup = this.ensureProcessGroup(campaign.id, 'faces', 'delete');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.addReports();
            return;
        }

        // Obtengo las selecciones de caras de la campaña
        const campaignFacesSelection = this.getCampaignFacesSelection(campaign.id);

        // Si no hay caras o si todas las caras están seleccionadas, marco el proceso como exitoso y avance al siguiente paso
        if (this.campaignFaces.length === 0 || this.campaignFaces.length === campaignFacesSelection.length) {
            processGroup.status = 'success';
            this.addReports();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, los creo
        if (processGroup.process.length === 0) {
            const facesToDelete = this.campaignFaces.filter((item) => !campaignFacesSelection.includes(item.id));

            // Si no hay caras para eliminar, marco el proceso como exitoso y avance al siguiente paso
            if (facesToDelete.length === 0) {
                processGroup.status = 'success';
                this.addReports();
                return;
            }

            facesToDelete.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.deleteFaceProcess(process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.addReports();
                }
            }
        );
    }

    /**
     * 5. Create the new campaigns based on the divisions
     */
    private createCampaigns(newCampaign = true): void {
        if (!this.campaign) return;

        let campaign: any;

        if (newCampaign) {
            // Obtengo las campañas pendientes
            const pendingCampaignDivisions = this.campaignDivisions.filter((item) =>
                this.campaignProcessGroups.every((dp) => dp.campaign_id !== item.id)
            );

            if (pendingCampaignDivisions.length === 0) return;

            // Obtengo la primera campaña pendiente
            campaign = pendingCampaignDivisions[0];

            // Creo un grupo de procesos de campañas
            this.campaignProcessGroups.push({
                campaign_id: campaign.id,
                processGroups: [],
            });
        }

        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        if (!newCampaign) {
            // Obtengo la campaña del grupo de procesos de campañas
            campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);
        }

        // Obtengo el grupo de procesos de creación de campaña
        const processGroup = this.ensureProcessGroup(lastCampaignProcessGroup.campaign_id, 'campaign', 'create');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.addArts();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, lo creo
        if (processGroup.process.length === 0) {
            processGroup.process.push(this.createProcess(this.campaign));
        }

        // Ejecutamos los procesos de creación de campañas
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.createCampaignProcess(campaign, process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.addArts();
                }
            }
        );
    }

    /***
     * 6. Add arts and faces to the newly created campaigns
     */
    private addArts(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de creación de artes
        const processGroup = this.ensureProcessGroup(campaign.id, 'arts', 'create');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.addFaces();
            return;
        }

        // Obtengo las selecciones de artes de la campaña
        const campaignArtsSelection = this.getCampaignArtsSelection(campaign.id);

        // Si no hay artes o si ningun arte está seleccionado, marco el proceso como exitoso y avance al siguiente paso
        if (this.campaignArts.length === 0 || campaignArtsSelection.length === 0) {
            processGroup.status = 'success';
            this.addFaces();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, los creo
        if (processGroup.process.length === 0) {
            const artsToAdd = this.campaignArts.filter((item) => campaignArtsSelection.includes(item.id));

            // Si no hay artes para crear, marco el proceso como exitoso y avance al siguiente paso
            if (artsToAdd.length === 0) {
                processGroup.status = 'success';
                this.addFaces();
                return;
            }

            artsToAdd.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Obtengo el grupo de procesos de creación de campaña
        const categoryCampaignProcessGroup = lastCampaignProcessGroup.processGroups.find(
            (item) => item.category === 'campaign'
        )!;

        const campaignId = categoryCampaignProcessGroup.process[0].result.data.id;

        // Ejecutamos los procesos de creación de artes
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.createArtProcess(campaignId, process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.addFaces();
                }
            }
        );
    }

    /**
     * 7. Add faces to the newly created campaigns
     */
    private addFaces(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de creación de caras
        const processGroup = this.ensureProcessGroup(campaign.id, 'faces', 'create');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.addDistributions();
            return;
        }

        // Obtengo las selecciones de caras de la campaña
        const campaignFacesSelection = this.getCampaignFacesSelection(campaign.id);

        // Si no hay caras o si ningun cara está seleccionado, marco el proceso como exitoso y avance al siguiente paso
        if (this.campaignFaces.length === 0 || campaignFacesSelection.length === 0) {
            processGroup.status = 'success';
            this.addDistributions();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, los creo
        if (processGroup.process.length === 0) {
            const facesToAdd = this.campaignFaces.filter((item) => campaignFacesSelection.includes(item.id));

            // Si no hay caras para crear, marco el proceso como exitoso y avance al siguiente paso
            if (facesToAdd.length === 0) {
                processGroup.status = 'success';
                this.addDistributions();
                return;
            }

            facesToAdd.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Obtengo el grupo de procesos de creación de campaña
        const categoryCampaignProcessGroup = lastCampaignProcessGroup.processGroups.find(
            (item) => item.category === 'campaign'
        )!;

        const campaignId = categoryCampaignProcessGroup.process[0].result.data.id;

        // Ejecutamos los procesos de creación de caras
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.createFaceProcess(campaignId, process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.addDistributions();
                }
            }
        );
    }

    /**
     * 8. Add distributions to the newly created campaigns
     */
    private addDistributions(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de creación de distribuciones
        const processGroup = this.ensureProcessGroup(campaign.id, 'distributions', 'create');

        // Si el grupo de procesos ya fue exitoso, avance al siguiente paso
        if (processGroup.status === 'success') {
            this.addReports();
            return;
        }

        // Obtengo las selecciones de artes y caras de la campaña
        const campaignArtsSelection = this.getCampaignArtsSelection(campaign.id);
        const campaignFacesSelection = this.getCampaignFacesSelection(campaign.id);

        // Si no hay distribuciones, artes o caras, o si ningun arte o cara está seleccionado, marco el proceso como exitoso y avance al siguiente paso
        if (
            this.distribution.length === 0 ||
            this.campaignArts.length === 0 ||
            this.campaignFaces.length === 0 ||
            campaignArtsSelection.length === 0 ||
            campaignFacesSelection.length === 0
        ) {
            processGroup.status = 'success';
            this.addReports();
            return;
        }

        // Si no existen un proceso en el grupo de procesos, lo creo
        if (processGroup.process.length === 0) {
            const distributionsToAdd = this.distribution.filter(
                (item) =>
                    campaignArtsSelection.includes(item.campaign.art.id) &&
                    campaignFacesSelection.includes(item.campaign.face.id)
            );

            // Si no hay distribuciones para crear, marco el proceso como exitoso y avance al siguiente paso
            if (distributionsToAdd.length === 0) {
                processGroup.status = 'success';
                this.addReports();
                return;
            }

            distributionsToAdd.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Obtengo los otros grupos de procesos del último grupo de procesos de campañas
        const categoryArtsProcessGroup = lastCampaignProcessGroup.processGroups.find(
            (item) => item.category === 'arts'
        )!;
        const categoryFacesProcessGroup = lastCampaignProcessGroup.processGroups.find(
            (item) => item.category === 'faces'
        )!;

        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => {
                const artProcess = categoryArtsProcessGroup.process.find(
                    (item) => item.reference.art.id === process.reference.art.id
                );
                const faceProcess = categoryFacesProcessGroup.process.find(
                    (item) => item.reference.face.id === process.reference.face.id
                );

                if (!artProcess || !faceProcess) {
                    return of(null);
                }

                return this.campaignDivisionProcessorService.createDistributionProcess(
                    artProcess,
                    faceProcess,
                    process
                );
            },
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, avance al siguiente paso
                if (processGroup.status === 'success') {
                    this.addReports();
                }
            }
        );
    }

    /**
     * 9. Add reports to the newly created campaigns
     */
    private addReports(): void {
        if (this.campaignProcessGroups.length === 0) return;

        // Obtengo el último grupo de procesos de campañas
        const lastCampaignProcessGroup = this.campaignProcessGroups[this.campaignProcessGroups.length - 1];

        // Obtengo la campaña del grupo de procesos de campañas
        const campaign = this.campaignDivisions.find((item) => item.id === lastCampaignProcessGroup.campaign_id);

        // Obtengo el grupo de procesos de creación de reportes
        const processGroup = this.ensureProcessGroup(campaign.id, 'reports', 'create');

        // Obtengo las campañas pendientes
        const pendingCampaignDivisions = this.campaignDivisions.filter((item) =>
            this.campaignProcessGroups.every((dp) => dp.campaign_id !== item.id)
        );

        // Si el grupo de procesos ya fue exitoso y no existe campañas pendientes, termino el proceso, de lo contrario avance al siguiente paso
        if (processGroup.status === 'success') {
            if (pendingCampaignDivisions.length === 0) {
                this.campaignProcessGroupStatus = 'success';
                this.sendNotification();
            } else {
                this.createCampaigns();
            }
            return;
        }

        // Obtengo las selecciones de reportes de la campaña
        const campaignReportsMap = this.campaignReportsMap.get(campaign.id) || [];

        // Si no hay reportes o si ningun reporte está seleccionado, marco el proceso como exitoso y si no existe campañas pendientes, termino el proceso, de lo contrario avance al siguiente paso
        if (campaignReportsMap.length === 0) {
            processGroup.status = 'success';

            if (pendingCampaignDivisions.length === 0) {
                this.campaignProcessGroupStatus = 'success';
                this.sendNotification();
            } else {
                this.createCampaigns();
            }
            return;
        }

        // Si no existen un proceso en el grupo de procesos, lo creo
        if (processGroup.process.length === 0) {
            campaignReportsMap.forEach((item) => {
                processGroup.process.push(this.createProcess(item));
            });
        }

        // Obtengo el grupo de procesos de creación de campaña
        const categoryCampaignProcessGroup = lastCampaignProcessGroup.processGroups.find(
            (item) => item.category === 'campaign'
        )!;

        const campaignId = categoryCampaignProcessGroup.process[0].result.data.id;

        // Ejecutamos los procesos de creación de reportes
        this.campaignDivisionProcessorService.executeProcesses(
            processGroup.process,
            (process) => this.campaignDivisionProcessorService.createReportProcess(campaignId, process),
            () => {
                const hasError = processGroup.process.some((item) => item.status === 'error');
                processGroup.status = hasError ? 'error' : 'success';

                // Si el proceso fue exitoso, si no existe campañas pendientes, termino el proceso, de lo contrario avance al siguiente paso
                if (processGroup.status === 'success') {
                    if (pendingCampaignDivisions.length === 0) {
                        this.campaignProcessGroupStatus = 'success';
                        this.sendNotification();
                    } else {
                        this.createCampaigns();
                    }
                }
            }
        );
    }

    /**
     * Send notification with the campaign division details
     */
    private sendNotification(): void {
        if (!this.campaign || !this.submittedData || !this.submittedData.is_notified) return;

        const notification = this.submittedData.notification;

        const params: EmailRequest<any[]> = {
            service: EMAILS[EMAIL_NAMES.CAMPAIGN_DIVISIONS].service,
            action: EMAILS[EMAIL_NAMES.CAMPAIGN_DIVISIONS].action,
            emails: notification?.emails ?? [],
            subject: notification?.subject,
            message: notification?.message,
            data: [],
        };

        this.campaignDivisions.forEach((campaign, index) => {
            params.data?.push({
                id: index === 0 ? this.campaign!.id : campaign.id,
                name: campaign.name,
                start_date: campaign.start_date,
                finish_date: campaign.finish_date,
                total_arts: this.getCampaignArtsSelection(campaign.id).length,
                total_faces: this.getCampaignFacesSelection(campaign.id).length,
            });
        });

        this.emailsService.create(params).subscribe();
    }

    // --------------------------------------------------------------------------------------------
    // @ Helper methods
    // --------------------------------------------------------------------------------------------

    private ensureProcessGroup(
        campaignId: number,
        category: ProcessGroup['category'],
        type: ProcessGroup['type']
    ): ProcessGroup {
        // Buscar o crear el grupo de procesos de campañas
        let campaignProcessGroup = this.campaignProcessGroups.find((item) => item.campaign_id === campaignId);

        if (!campaignProcessGroup) {
            campaignProcessGroup = {
                campaign_id: campaignId,
                processGroups: [],
            };

            this.campaignProcessGroups.push(campaignProcessGroup);
        }

        // Buscar o crear el grupo de procesos específico
        let processGroup = campaignProcessGroup.processGroups.find(
            (item) => item.category === category && item.type === type
        );

        if (!processGroup) {
            processGroup = {
                category: category,
                type: type,
                status: 'pending',
                process: [],
            };

            campaignProcessGroup.processGroups.push(processGroup);
        }

        return processGroup;
    }

    private createProcess(reference: any): Process {
        return {
            reference: reference,
            status: 'pending',
            result: null,
        };
    }

    private getCampaignArtsSelection(campaignId: number): number[] {
        return this.campaignArtsSelectionMap.get(campaignId) || [];
    }

    private getCampaignFacesSelection(campaignId: number): number[] {
        return this.campaignFacesSelectionMap.get(campaignId) || [];
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public goToCampaigns(): void {
        this.router.navigate(['cms/campaigns']);
    }

    public retryFailedProcess(processGroup: ProcessGroup): void {
        processGroup.status = 'pending';

        processGroup.process.forEach((item) => {
            if (item.status === 'error') {
                item.status = 'pending';
                item.result = null;
            }
        });

        switch (processGroup.category) {
            case 'campaign':
                if (processGroup.type === 'update') this.updateCampaigns();
                if (processGroup.type === 'create') this.createCampaigns(false);
                break;
            case 'distributions':
                if (processGroup.type === 'delete') this.deleteDistributions();
                if (processGroup.type === 'create') this.addDistributions();
                break;
            case 'arts':
                if (processGroup.type === 'delete') this.deleteArts();
                if (processGroup.type === 'create') this.addArts();
                break;
            case 'faces':
                if (processGroup.type === 'delete') this.deleteFaces();
                if (processGroup.type === 'create') this.addFaces();
                break;
            case 'reports':
                if (processGroup.type === 'create') this.addReports();
                break;
        }
    }

    public validationRemoveProcess(type: string, category: string): boolean {
        if (
            type === 'create' &&
            (category === 'arts' || category === 'faces' || category === 'distributions' || category === 'reports')
        ) {
            return true;
        }

        if (type === 'delete' && (category === 'arts' || category === 'faces' || category === 'distributions')) {
            return true;
        }

        return false;
    }

    /**
     * Remove a process from the process group and update the selections accordingly
     * @param type - The type of process (create or delete)
     * @param category - The category of the process (arts, faces, distributions, reports)
     */
    public removeProcess(
        type: string,
        category: string,
        campaignProcessGroup: CampaignProcessGroup,
        processGroup: ProcessGroup,
        process: Process
    ): void {
        const index = processGroup.process.indexOf(process);

        if (index > -1) {
            processGroup.process.splice(index, 1);
        }

        switch (category) {
            case 'arts': {
                const artsSelection = this.getCampaignArtsSelection(campaignProcessGroup.campaign_id);
                const artIndex = artsSelection.indexOf(process.reference.id);

                switch (type) {
                    case 'create':
                        if (artIndex > -1) {
                            artsSelection.splice(artIndex, 1);
                            this.campaignArtsSelectionMap.set(campaignProcessGroup.campaign_id, artsSelection);
                            this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
                        }
                        break;
                    case 'delete':
                        if (artIndex === -1) {
                            artsSelection.push(process.reference.id);
                            this.campaignArtsSelectionMap.set(campaignProcessGroup.campaign_id, artsSelection);
                            this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
                        }
                        break;
                }
                break;
            }
            case 'faces': {
                const facesSelection = this.getCampaignFacesSelection(campaignProcessGroup.campaign_id);
                const faceIndex = facesSelection.indexOf(process.reference.id);

                switch (type) {
                    case 'create':
                        if (faceIndex > -1) {
                            facesSelection.splice(faceIndex, 1);
                            this.campaignFacesSelectionMap.set(campaignProcessGroup.campaign_id, facesSelection);
                            this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
                        }
                        break;
                    case 'delete':
                        if (faceIndex === -1) {
                            facesSelection.push(process.reference.id);
                            this.campaignFacesSelectionMap.set(campaignProcessGroup.campaign_id, facesSelection);
                            this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
                        }
                        break;
                }
                break;
            }
            case 'distributions': {
                const artsSelection = this.getCampaignArtsSelection(campaignProcessGroup.campaign_id);
                const artIndex = artsSelection.indexOf(process.reference.campaign.art.id);

                const facesSelection = this.getCampaignFacesSelection(campaignProcessGroup.campaign_id);
                const faceIndex = facesSelection.indexOf(process.reference.campaign.face.id);

                switch (type) {
                    case 'delete': {
                        if (artIndex === -1) {
                            artsSelection.push(process.reference.id);
                            this.campaignArtsSelectionMap.set(campaignProcessGroup.campaign_id, artsSelection);
                            this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
                        }

                        if (faceIndex === -1) {
                            facesSelection.push(process.reference.id);
                            this.campaignFacesSelectionMap.set(campaignProcessGroup.campaign_id, facesSelection);
                            this.campaignDivisionService.setCampaignFacesSelectionMap(this.campaignFacesSelectionMap);
                        }
                        break;
                    }
                }
                break;
            }
            case 'reports': {
                const reportsSelection = this.campaignReportsMap.get(campaignProcessGroup.campaign_id) || [];
                const reportIndex = reportsSelection.findIndex((item) => item.id === process.reference.id);

                switch (type) {
                    case 'create': {
                        if (reportIndex > -1) {
                            reportsSelection.splice(reportIndex, 1);
                            this.campaignReportsMap.set(campaignProcessGroup.campaign_id, reportsSelection);
                            this.campaignDivisionService.setCampaignReportsMap(this.campaignReportsMap);
                        }
                        break;
                    }
                }
                break;
            }
        }
    }

    public getCampaignDivision(id: number, campaignDivisions: any[]): any {
        return campaignDivisions.find((item) => item.id === id);
    }

    /**
     * Get the progress of processes in a division
     */
    public getProcessesProgress(processes: Process[]): { success: number; error: number; pending: number } {
        const progress = {
            success: 0,
            error: 0,
            pending: 0,
        };

        processes.forEach((process) => {
            if (process.status === 'success') progress.success += 1;
            if (process.status === 'error') progress.error += 1;
            if (process.status === 'pending') progress.pending += 1;
        });

        return progress;
    }

    public getTranslations(category: string, type: string): string {
        switch (type) {
            case 'update':
                type = 'updating';
                break;
            case 'delete':
                type = 'deleting';
                break;
            case 'create':
                type = 'creating';
                break;
        }

        return `${category}.${type}`;
    }

    public getErrorDetails(error: HttpErrorResponse): string {
        if (!error) return '';

        let errorMessage = '';

        if (error.error.data) {
            if (isObject(error.error.data)) {
                Object.entries(error.error.data).forEach(([key, value]) => {
                    value = Array.isArray(value) ? value.join(', ') : value;
                    errorMessage += `${key}: ${value}\n`;
                });
            }

            if (isArray(error.error.data) && error.error.data.length > 0) {
                errorMessage += error.error.data.join(', ');
            } else {
                errorMessage += error.error.message ?? error.message;
            }
        } else {
            errorMessage += error.error.message ?? error.message;
        }

        return errorMessage;
    }

    public getTimeInDays(start: string, end: string): string {
        return Duration.convertRangeToReadableTime(start, end, 1);
    }
}
