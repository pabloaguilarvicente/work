/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BoardCampaignsService } from '@modules/admin/cms/campaigns/board-campaigns/board-campaigns.service';
import { ArtsComponent } from '@modules/admin/cms/campaigns/campaigns-elements/arts/arts.component';
import { BasicInformationComponent } from '@modules/admin/cms/campaigns/campaigns-elements/basic-information/basic-information.component';
import { DistributionComponent } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.component';
import { FacesComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.component';
import { NotificationsComponent } from '@modules/admin/cms/campaigns/campaigns-elements/notifications/notifications.component';
import { ReportsComponent } from '@modules/admin/cms/campaigns/campaigns-elements/reports/reports.component';
import { SummaryComponent } from '@modules/admin/cms/campaigns/campaigns-elements/summary/summary.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceId } from '@shared/models/services.model';
import { ClientsService } from '@shared/services/clients.service';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaigns-edition',
    templateUrl: './campaigns-edition.component.html',
    imports: [
        AsyncPipe,
        MatTabsModule,
        MatTooltipModule,
        TranslateModule,
        FuseAlertComponent,
        InvianHeaderDetailsComponent,
        // Components
        BasicInformationComponent,
        ArtsComponent,
        FacesComponent,
        DistributionComponent,
        ReportsComponent,
        NotificationsComponent,
        SummaryComponent,
    ],
})
export class CampaignsEditionComponent implements OnInit, IDeactivateComponent, OnDestroy {
    private haveBoard = this.clientsService.services.find((service) => service.id === ServiceId.BOARD) !== undefined;
    private onDestroy = new Subject<void>();

    @ViewChild('basicInformation', { static: false }) basicInformation?: BasicInformationComponent;
    @ViewChild('distribution', { static: false }) distribution?: DistributionComponent;

    public campaign$: Observable<Campaign | null>;
    public campaignSettings!: CampaignSettings;
    public computedStatus: 'finalized' | 'published' | 'pending' = 'pending';
    public lazyLoaded: Record<string, boolean> = {
        faces: false,
        arts: false,
        distribution: false,
        reports: false,
        summary: false,
    };
    public loading = true;

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private clientsService: ClientsService,
        private campaignService: CampaignsService,
        private boardCampaignsService: BoardCampaignsService
    ) {
        this.campaign$ = this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy));
    }

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.campaignService.setCampaignSettingsByKey('mode', 'update');
            this.getCampaign(id);
        });

        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });

        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign || this.campaignSettings.mode !== 'update') return;

            this.computedStatus = this.getComputedStatus(campaign.status, campaign.start_date, campaign.finish_date);
            this.campaignService.campaignSettingsNext = {
                mode: 'update',
                editable: {
                    basicInformation: this.computedStatus !== 'finalized',
                    faces: this.computedStatus !== 'finalized',
                    arts: this.computedStatus !== 'finalized',
                    distribution: this.computedStatus !== 'finalized',
                    reports: this.computedStatus !== 'finalized',
                    notifications: this.computedStatus !== 'finalized',
                    summary: this.computedStatus !== 'finalized',
                },
                fullfilled: {
                    basicInformation: true,
                    faces: campaign.total.faces_digital + campaign.total.faces_static,
                    arts: campaign.total.arts ?? 0,
                    distribution: false,
                    reports: campaign.total.reports ?? 0,
                    notifications: null,
                    summary:
                        campaign.total.faces_digital_collisions +
                        campaign.total.faces_static_collisions +
                        (campaign.total.arts_without_faces ?? 0) +
                        (campaign.total.faces_digital_without_arts ?? 0) +
                        (campaign.total.faces_static_without_arts ?? 0),
                },
            };
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        this.campaignService.cleanData();
        this.cleanBoardCampaigns();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaign(id: number): void {
        this.loading = true;
        this.campaignService.find(id).subscribe({
            next: (response) => {
                if (id !== response.data.id) {
                    // After getting a new campaign, we clean the data and set the new opportunity.
                    // This avoid conflicts when the user navigates to another campaign without refreshing the page or
                    // leaving the details page.
                    this.campaignService.cleanData();
                }

                const campaign = response.data;
                this.computedStatus = this.getComputedStatus(
                    campaign.status,
                    campaign.start_date,
                    campaign.finish_date
                );
                this.loading = false;
                this.campaignService.campaignNext = campaign;

                this.getBoardCampaigns(id);
            },
        });
    }

    private getComputedStatus(
        status: string,
        startDate: string,
        finishDate: string
    ): 'finalized' | 'published' | 'pending' {
        if (!startDate || !finishDate || status === 'finalized') {
            return 'finalized';
        }

        const currentDate = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const finish = new Date(finishDate + DateFormat.END_HOUR);

        if (currentDate.getTime() > finish.getTime()) {
            return 'finalized';
        }

        if (currentDate.getTime() > start.getTime() && currentDate.getTime() < finish.getTime()) {
            return 'published';
        }

        return 'pending';
    }

    /**
     * Get Campaigns Board
     */
    private getBoardCampaigns(id: number) {
        if (!this.haveBoard) return;

        const params = {
            fields: ['id', 'campaign_id'],
            campaigns: id,
            paginate: false,
        };
        this.boardCampaignsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.boardCampaignsService.boardCampaign = {
                        campaign_id: response.data[0].campaign_id,
                        board_campaign_id: response.data[0].id,
                    };
                }
            },
        });
    }

    /**
     * Clean Campaigns Board
     */
    private cleanBoardCampaigns(): void {
        this.boardCampaignsService.boardCampaign = null;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onTabChange(event: any) {
        switch (event.index) {
            case 0:
                this.campaignService.tabNext = 'basicInfo';
                break;
            case 1:
                this.campaignService.tabNext = 'arts';
                this.lazyLoaded['arts'] = true;
                break;
            case 2:
                this.campaignService.tabNext = 'faces';
                this.lazyLoaded['faces'] = true;
                break;
            case 3:
                this.campaignService.tabNext = 'distribution';
                this.lazyLoaded['distribution'] = true;
                break;
            case 4:
                this.campaignService.tabNext = 'reports';
                this.lazyLoaded['reports'] = true;
                break;
            case 5:
                this.campaignService.tabNext = 'summary';
                this.lazyLoaded['summary'] = true;
        }
    }

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.formGroup?.dirty || this.distribution?.hasChanges()) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
