/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianCurrenciesPipe } from '@invian/pipes/currencies/currencies.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { BoardCampaignsService } from '@modules/admin/cms/campaigns/board-campaigns/board-campaigns.service';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CollisionsComponent } from '@modules/admin/cms/campaigns/campaigns-elements/summary/collisions/collisions.component';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceId } from '@shared/models/services.model';
import { BasicSelector } from '@shared/models/simple.model';
import { ClientsService } from '@shared/services/clients.service';
import { StepperService } from '@shared/services/stepper.service';
import { ApexOptions } from 'ng-apexcharts';
import { Subject, merge, takeUntil } from 'rxjs';

@Component({
    selector: 'campaigns-summary',
    templateUrl: './summary.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianCurrenciesPipe,
        InvianNumbersPipe,
    ],
})
export class SummaryComponent implements OnInit, AfterViewInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public campaign!: Campaign;
    public campaignSettings!: CampaignSettings;
    public chartFilter: BasicSelector = {
        value: 1,
        label: 'cpm.per_day',
    };
    public chartOptions!: ApexOptions;
    public filterConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: [
                {
                    value: 'label',
                },
            ],
        },
        dataSource: [
            {
                value: 1,
                label: 'cpm.per_day',
            },
            {
                value: 2,
                label: 'reproductions.per_day',
            },
        ],
    };
    public loading = false;

    public labelledDays = '';

    public haveBoard = this.clientsService.services.find((service) => service.id === ServiceId.BOARD) !== undefined;
    public campaignInBoard = false;
    public synchronizingCampaign = false;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private clientsService: ClientsService,
        public stepperService: StepperService,
        private campaignService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignFacesService: CampaignsFacesService,
        private boardCampaignsService: BoardCampaignsService
    ) {}

    ngOnInit() {
        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });

        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            if (!campaign) return;

            this.campaign = campaign;

            this.labelledDays = Duration.convertRangeToReadableTime(
                this.campaign.start_date,
                this.campaign.finish_date,
                1
            );

            if (this.campaignSettings.mode === 'create') {
                this.reloadMetrics();
            }
        });

        merge(
            this.campaignFacesService.onCreate,
            this.campaignFacesService.onDelete,
            this.campaignsArtsService.onCreateArt,
            this.campaignsArtsService.onDeleteArt,
            this.campaignService.distributionHasChanged
        )
            .pipe(takeUntil(this.onDestroy))
            .subscribe(() => {
                this.reloadMetrics();
            });

        this.initChart();
    }

    ngAfterViewInit(): void {
        this.getBoardCampaigns();
    }

    ngOnDestroy() {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * If the campaign is in board, block the date input
     */
    private getBoardCampaigns(): void {
        this.boardCampaignsService.boardCampaign$.pipe(takeUntil(this.onDestroy)).subscribe((data) => {
            if (data) {
                this.campaignInBoard = true;
            }
        });
    }

    private reloadMetrics(): void {
        this.campaignService.getCampaign(this.campaign.id).subscribe((response) => {
            this.campaign = response.data;

            this.campaignService.setCampaignSettingsByKey(
                'fullfilled.summary',
                (this.campaign.total.faces_digital_collisions || 0) +
                    (this.campaign.total.faces_static_collisions || 0) +
                    (this.campaign.total.faces_digital_without_arts || 0) +
                    (this.campaign.total.faces_static_without_arts || 0) +
                    (this.campaign.total.arts_without_faces || 0)
            );
        });
    }

    private metricsToString(): string {
        let msg = '';
        msg += `*${this.translateService.instant('campaign.label')} | ${this.translateService.instant(
            'summary.label'
        )}*\n`;
        msg += `${this.translateService.instant('campaign.label')}: ${this.campaign.name}\n`;

        msg += `${this.translateService.instant('negotiated_price.label')}: ${Currencies.format(this.campaign.amount)}\n`;
        msg += `${this.translateService.instant('reproductions.per_day')}: ${Numbers.format(
            this.campaign.total.guaranteed_reproductions
        )}\n`;
        msg += `${this.translateService.instant('impacts.per_day')}: ${Numbers.format(this.campaign.total.impacts)}\n`;

        msg += `${this.translateService.instant('faces.static_with_collision')}: ${
            this.campaign.total.faces_static_collisions
        }\n`;
        msg += `${this.translateService.instant('faces.digital_with_collision')}: ${
            this.campaign.total.faces_digital_collisions
        }\n`;

        msg += `${this.translateService.instant('faces.digital_without_arts')}: ${
            this.campaign.total.faces_digital_without_arts
        }\n`;
        msg += `${this.translateService.instant('faces.static_without_arts')}: ${
            this.campaign.total.faces_static_without_arts
        }\n`;
        msg += `${this.translateService.instant('arts.without_face')}: ${this.campaign.total.arts_without_faces}\n`;

        msg += `${this.translateService.instant('faces.label')} - ${this.translateService.instant('digital.label')}: ${
            this.campaign.total.faces_digital
        }\n`;
        msg += `${this.translateService.instant('faces.label')} - ${this.translateService.instant('static.label')}: ${
            this.campaign.total.faces_static
        }\n`;
        msg += `${this.translateService.instant('arts.label')}: ${this.campaign.total.arts}\n`;
        msg += `${this.translateService.instant('reports.label')}: ${this.campaign.total.reports}\n`;

        msg += `${this.translateService.instant('price.faces')}: ${Currencies.format(this.campaign.total.price)}\n`;
        msg += `${this.translateService.instant('cost_per_day.faces')}: ${Currencies.format(
            this.campaign.total.cost
        )}\n`;
        msg += `${this.translateService.instant('balance.per_day')}: ${Currencies.format(
            this.campaign.total.price - this.campaign.total.price
        )}\n`;

        return msg;
    }

    private initChart(): void {
        this.chartOptions = {
            series: [
                {
                    name: 'Likes',
                    data: [4, 3, 10, 9, 29, 19, 22, 9, 12, 7, 19, 5, 13, 9, 17, 2, 7, 5],
                },
            ],
            chart: {
                height: 350,
                type: 'line',
                toolbar: {
                    show: false,
                },
            },
            stroke: {
                width: 7,
                curve: 'smooth',
            },
            xaxis: {
                type: 'datetime',
                categories: [
                    '1/11/2022',
                    '2/11/2022',
                    '3/11/2022',
                    '4/11/2022',
                    '5/11/2022',
                    '6/11/2022',
                    '7/11/2022',
                    '8/11/2022',
                    '9/11/2022',
                    '10/11/2022',
                    '11/11/2022',
                    '12/11/2022',
                    '1/11/2023',
                    '2/11/2023',
                    '3/11/2023',
                    '4/11/2023',
                    '5/11/2023',
                    '6/11/2023',
                ],
                labels: {},
            },

            markers: {
                size: 4,
                colors: ['#FFA41B'],
                strokeColors: '#fff',
                strokeWidth: 2,
                hover: {
                    size: 7,
                },
            },
            yaxis: {
                min: -10,
                max: 40,
            },
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCopy(): void {
        this.clipboard.copy(this.metricsToString());
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public onViewCollision(): void {
        this.matDialog.open(CollisionsComponent, {
            data: {
                campaign: this.campaign,
            },
            autoFocus: false,
            width: '95%',
            maxWidth: '1000px',
            maxHeight: '90vh',
        });
    }

    public onTypeChange(event: any): void {
        this.chartFilter = event;
    }

    /**
     * Synchronization service with board
     */
    public boardCampaignsSynchronize(): void {
        if (!this.haveBoard || !this.campaign || this.campaign.total.faces_digital > 0) return;

        this.synchronizingCampaign = true;

        this.boardCampaignsService.boardCampaignsSynchronize(this.campaign.id).subscribe({
            next: (response) => {
                if (response.data && Object.keys(response.data).length !== 0) {
                    this.boardCampaignsService.boardCampaign = {
                        campaign_id: response.data.campaign_id,
                        board_campaign_id: response.data.id,
                    };
                    this.invianMessages.success('replicate_to_board.synchronized');
                } else {
                    this.invianMessages.error('replicate_to_board.unsynchronized');
                }

                this.synchronizingCampaign = false;
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message, 'replicate_to_board.unsynchronized');
                this.synchronizingCampaign = false;
            },
        });
    }
}
